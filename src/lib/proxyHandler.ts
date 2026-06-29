import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { 
  validateApiKey, 
  incrementApiKeyUsage, 
  checkCache, 
  setCache, 
  addLog, 
  getConfig 
} from './db';

// Rate Limiting Map (in-memory state)
const rateLimitMap = new Map<string, number[]>();

// Pricing model per million tokens (USD)
interface ModelPricing {
  inputPerMillion: number;
  outputPerMillion: number;
}

const PRICING_TABLE: Record<string, ModelPricing> = {
  'llama-3.3-70b-versatile': { inputPerMillion: 0.59, outputPerMillion: 0.79 },
  'llama3-8b-8192': { inputPerMillion: 0.05, outputPerMillion: 0.08 },
  'mixtral-8x7b-32768': { inputPerMillion: 0.27, outputPerMillion: 0.27 },
  'gpt-4o': { inputPerMillion: 5.00, outputPerMillion: 15.00 },
  'gpt-4o-mini': { inputPerMillion: 0.15, outputPerMillion: 0.60 }
};

function getModelPricing(modelName: string): ModelPricing {
  const norm = modelName.toLowerCase();
  for (const [key, pricing] of Object.entries(PRICING_TABLE)) {
    if (norm.includes(key)) {
      return pricing;
    }
  }
  // Default fallback pricing
  return { inputPerMillion: 0.15, outputPerMillion: 0.20 };
}

// Compute SHA-256 hash of a string
export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

// Intercepts and processes LLM completions
export async function handleProxyRequest(
  req: NextRequest,
  routeParams: { route: string[] }
) {
  const startTime = Date.now();
  const endpoint = routeParams.route.join('/');
  
  // We only proxy chat completions in this version
  if (endpoint !== 'chat/completions') {
    return NextResponse.json({ error: 'Endpoint not supported by PromptShield' }, { status: 404 });
  }

  // 1. Authenticate Request
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized: Missing API Key' }, { status: 401 });
  }

  const apiKeyString = authHeader.replace('Bearer ', '').trim();
  const apiKeyData = validateApiKey(apiKeyString);

  if (!apiKeyData) {
    return NextResponse.json({ error: 'Unauthorized: Invalid PromptShield Key' }, { status: 401 });
  }

  // 2. Budget Balance Check
  if (apiKeyData.usedCredits >= apiKeyData.maxCredits) {
    return NextResponse.json({ 
      error: 'Billing limit reached: Monthly credit budget exceeded.',
      code: 'BUDGET_EXCEEDED'
    }, { status: 402 });
  }

    // 1.5 Extract Metadata Headers
    const userId = req.headers.get('x-promptshield-user-id') || undefined;
    const environment = req.headers.get('x-promptshield-env') || undefined;

    // 3. Local Rate-Limit Check (Isolated per End-User if provided)
    const now = Date.now();
    const limitWindow = 60 * 1000; // 1 minute window
    const rateLimitKey = userId ? `${apiKeyString}:${userId}` : apiKeyString;
    let timestamps = rateLimitMap.get(rateLimitKey) || [];
    
    // Clean up expired timestamps
    timestamps = timestamps.filter((t) => now - t < limitWindow);
    
    if (timestamps.length >= apiKeyData.rateLimit) {
      return NextResponse.json({ 
        error: userId
          ? `Rate limit exceeded: End-user '${userId}' has exceeded the limit of ${apiKeyData.rateLimit} requests per minute.`
          : `Rate limit exceeded: Limit is ${apiKeyData.rateLimit} requests per minute.`,
        code: 'RATE_LIMIT_EXCEEDED'
      }, { status: 429 });
    }
    
    // Record current request timestamp
    timestamps.push(now);
    rateLimitMap.set(rateLimitKey, timestamps);

  // 4. Parse Request Payload
  let bodyJson: any;
  try {
    bodyJson = await req.json();
  } catch (err) {
    return NextResponse.json({ error: 'Bad Request: Invalid JSON body' }, { status: 400 });
  }

  const messages = bodyJson.messages || [];
  const model = bodyJson.model || 'llama-3.3-70b-versatile';
  const isStream = !!bodyJson.stream;

  // 5. Prompt Caching
  const promptHashContent = JSON.stringify({ messages, model });
  const promptHash = sha256(promptHashContent);

  const config = getConfig();
  if (config.cachingEnabled) {
    const cachedResponse = checkCache(promptHash);
    if (cachedResponse) {
      const latency = Date.now() - startTime;
      
      // Log cache hit
      await addLog({
        apiKeyName: apiKeyData.name,
        model,
        tokens: 0,
        cost: 0,
        latencyMs: latency,
        wasCached: true,
        promptHash,
        userId,
        environment
      });

      return new Response(JSON.stringify(cachedResponse.response), {
        headers: {
          'Content-Type': 'application/json',
          'x-promptshield-cache': 'HIT',
          'x-promptshield-latency': `${latency}ms`
        }
      });
    }
  }

  // 6. Upstream Forwarding Logic
  let primaryApiKey = config.primaryApiKey;
  let failoverApiKey = config.failoverApiKey;

  if (!primaryApiKey) {
    return NextResponse.json({ 
      error: 'Configuration Error: No upstream LLM API Key set in PromptShield dashboard.' 
    }, { status: 500 });
  }

  let upstreamUrl = 'https://api.groq.com/openai/v1/chat/completions';
  let targetApiKey = primaryApiKey;

  // If using OpenAI models explicitly
  if (model.startsWith('gpt-')) {
    upstreamUrl = 'https://api.openai.com/v1/chat/completions';
    targetApiKey = failoverApiKey || primaryApiKey; // fallback if no openai key
  }

  const headers = new Headers();
  headers.set('Content-Type', 'application/json');
  headers.set('Authorization', `Bearer ${targetApiKey}`);

  const fetchUpstream = async (url: string, key: string) => {
    headers.set('Authorization', `Bearer ${key}`);
    return fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyJson)
    });
  };

  let response: Response;
  let usedFailover = false;

  try {
    response = await fetchUpstream(upstreamUrl, targetApiKey);
    
    // Check for failure to trigger failover
    if (!response.ok && config.failoverEnabled && failoverApiKey) {
      console.warn(`Primary upstream failed with status ${response.status}. Attempting failover...`);
      usedFailover = true;
      // Fallback model logic (if primary was Groq, switch to OpenAI model, etc.)
      const failoverModel = model.startsWith('gpt-') ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';
      const failoverUrl = failoverModel.startsWith('gpt-') 
        ? 'https://api.openai.com/v1/chat/completions' 
        : 'https://api.groq.com/openai/v1/chat/completions';
      
      const failoverBody = { ...bodyJson, model: failoverModel };
      response = await fetch(failoverUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${failoverApiKey}`
        },
        body: JSON.stringify(failoverBody)
      });
    }
  } catch (err: any) {
    if (config.failoverEnabled && failoverApiKey) {
      console.warn('Primary fetch threw error, attempting failover...', err.message);
      usedFailover = true;
      const failoverModel = model.startsWith('gpt-') ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';
      const failoverUrl = failoverModel.startsWith('gpt-') 
        ? 'https://api.openai.com/v1/chat/completions' 
        : 'https://api.groq.com/openai/v1/chat/completions';
      
      try {
        response = await fetch(failoverUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${failoverApiKey}`
          },
          body: JSON.stringify({ ...bodyJson, model: failoverModel })
        });
      } catch (failoverErr: any) {
        return NextResponse.json({ 
          error: `Upstream connection failed: ${failoverErr.message}` 
        }, { status: 502 });
      }
    } else {
      return NextResponse.json({ 
        error: `Upstream connection failed: ${err.message}` 
      }, { status: 502 });
    }
  }

  if (!response.ok) {
    const errorText = await response.text();
    return new Response(errorText, { 
      status: response.status, 
      headers: { 'Content-Type': 'application/json' } 
    });
  }

  // Determine actual model used after potential failover
  const finalModel = usedFailover 
    ? (model.startsWith('gpt-') ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini') 
    : model;
  
  const pricing = getModelPricing(finalModel);

  // 7. Process Response Stream OR Standard Response
  if (!isStream) {
    const resData = await response.json();
    const latency = Date.now() - startTime;
    
    // Extract tokens
    const promptTokens = resData.usage?.prompt_tokens || 0;
    const completionTokens = resData.usage?.completion_tokens || 0;
    const totalTokens = promptTokens + completionTokens;

    // Calculate cost in USD
    const cost = ((promptTokens / 1000000) * pricing.inputPerMillion) + 
                 ((completionTokens / 1000000) * pricing.outputPerMillion);

    // Save to Cache and Logs
    await setCache(promptHash, resData);
    await incrementApiKeyUsage(apiKeyString, cost);
    await addLog({
      apiKeyName: apiKeyData.name,
      model: finalModel,
      tokens: totalTokens,
      cost,
      latencyMs: latency,
      wasCached: false,
      promptHash,
      userId,
      environment
    });

    return NextResponse.json(resData, {
      headers: {
        'x-promptshield-cache': 'MISS',
        'x-promptshield-latency': `${latency}ms`
      }
    });
  }

  // 8. Stream piping & Token-parsing
  const upstreamStream = response.body;
  if (!upstreamStream) {
    return NextResponse.json({ error: 'Empty upstream stream body' }, { status: 500 });
  }

  const reader = upstreamStream.getReader();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8');

  let accumulatedContent = '';
  let promptTokensEstimated = messages.reduce((acc: number, m: any) => acc + (m.content?.split(/\s+/).length || 0) * 1.3, 0) + 10;
  let completionTokensEstimated = 0;
  let finalResponseJson: any = null;

  const customStream = new ReadableStream({
    async start(controller) {
      let isDone = false;
      
      while (!isDone) {
        let chunk;
        try {
          chunk = await reader.read();
        } catch (readErr) {
          controller.error(readErr);
          break;
        }

        if (chunk.done) {
          isDone = true;
          break;
        }

        const rawText = decoder.decode(chunk.value, { stream: true });
        
        // Pass stream chunk forward instantly to minimize latency
        controller.enqueue(chunk.value);

        // Parse chunks to accumulate content and extract tokens if provided by provider
        const lines = rawText.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.slice(6).trim();
            if (dataStr === '[DONE]') continue;
            
            try {
              const dataJson = JSON.parse(dataStr);
              // Save a copy of the response template to reconstruct cache payload later
              if (!finalResponseJson && dataJson.id) {
                finalResponseJson = {
                  id: dataJson.id,
                  object: 'chat.completion',
                  created: dataJson.created,
                  model: dataJson.model,
                  choices: [
                    {
                      index: 0,
                      message: { role: 'assistant', content: '' },
                      finish_reason: 'stop'
                    }
                  ],
                  usage: null
                };
              }

              const delta = dataJson.choices?.[0]?.delta;
              if (delta?.content) {
                accumulatedContent += delta.content;
                completionTokensEstimated++;
              }

              // Extract exact token counts if the streaming endpoint returns them
              if (dataJson.usage) {
                promptTokensEstimated = dataJson.usage.prompt_tokens;
                completionTokensEstimated = dataJson.usage.completion_tokens;
              }
            } catch (e) {
              // Ignore parse errors from partial chunk splits
            }
          }
        }
      }

      controller.close();

      // Post-stream operations: cost deduction, log entry, and cache write
      const latency = Date.now() - startTime;
      const promptTokens = Math.ceil(promptTokensEstimated);
      const completionTokens = Math.ceil(completionTokensEstimated);
      const totalTokens = promptTokens + completionTokens;

      const cost = ((promptTokens / 1000000) * pricing.inputPerMillion) + 
                   ((completionTokens / 1000000) * pricing.outputPerMillion);

      // Perform final updates asynchronously
      await incrementApiKeyUsage(apiKeyString, cost);
      
      // Save logs
      await addLog({
        apiKeyName: apiKeyData.name,
        model: finalModel,
        tokens: totalTokens,
        cost,
        latencyMs: latency,
        wasCached: false,
        promptHash,
        userId,
        environment
      });

      // Write constructed object to cache so subsequent requests return instantly (even if they stream, we cache the final full JSON payload)
      if (finalResponseJson) {
        finalResponseJson.choices[0].message.content = accumulatedContent;
        finalResponseJson.usage = {
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          total_tokens: totalTokens
        };
        await setCache(promptHash, finalResponseJson);
      }
    }
  });

  return new Response(customStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'x-promptshield-cache': 'MISS'
    }
  });
}
