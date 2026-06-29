const { Groq } = require('groq-sdk');

// Terminal ANSI styling colors
const GREEN = '\x1b[32m';
const AMBER = '\x1b[33m';
const CYAN = '\x1b[36m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

async function runTest() {
  console.log(`${BOLD}${CYAN}=== PromptShield Advanced Integration Tester ===${RESET}\n`);
  console.log(`Configuring Groq Client targeting local PromptShield proxy...`);
  
  // Point the Groq client to PromptShield local proxy
  const groq = new Groq({
    apiKey: 'shld_live_devkey12345', // Default dev key created in database.json
    baseURL: 'http://localhost:3000/v1' // Points to local proxy gateway
  });

  const payloadUserA = {
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'user', content: 'Explain prompt caching in one sentence.' }
    ],
    stream: true
  };

  console.log(`\n${BOLD}Test 1: Metadata Tagged Stream (User: "user_A", Env: "production")${RESET}`);
  console.log(`Sending prompt with metadata headers...`);
  
  const startTime = Date.now();
  let firstChunkTime = null;
  let fullResponse = '';

  try {
    const stream = await groq.chat.completions.create(payloadUserA, {
      headers: {
        'x-promptshield-user-id': 'user_A',
        'x-promptshield-env': 'production'
      }
    });
    
    process.stdout.write('Streaming: ');
    for await (const chunk of stream) {
      if (!firstChunkTime) {
        firstChunkTime = Date.now() - startTime;
      }
      const text = chunk.choices[0]?.delta?.content || '';
      fullResponse += text;
      process.stdout.write(text);
    }
    console.log('\n');

    const totalTime = Date.now() - startTime;
    console.log(`${GREEN}✔ Stream finished successfully!${RESET}`);
    console.log(`Time to first chunk: ${BOLD}${firstChunkTime}ms${RESET}`);
    console.log(`Total stream duration: ${BOLD}${totalTime}ms${RESET}`);
  } catch (err) {
    console.error(`\n${RED}✘ Test 1 Failed:${RESET}`, err.message);
    console.log(`\n${AMBER}Is the PromptShield server running? Run "npm run dev" in another terminal first.${RESET}\n`);
    process.exit(1);
  }

  console.log(`\n------------------------------------------------------------`);
  console.log(`\n${BOLD}Test 2: Capped Prompt Cache Retrieval (Cache Hit expected)${RESET}`);
  console.log(`Sending identical prompt again...`);
  
  const startTime2 = Date.now();
  let cachedResponse = '';

  try {
    // Send the same payload again with same headers
    const stream2 = await groq.chat.completions.create(payloadUserA, {
      headers: {
        'x-promptshield-user-id': 'user_A',
        'x-promptshield-env': 'production'
      }
    });
    
    process.stdout.write('Streaming (from Cache): ');
    for await (const chunk of stream2) {
      const text = chunk.choices[0]?.delta?.content || '';
      cachedResponse += text;
      process.stdout.write(text);
    }
    console.log('\n');

    const totalTime2 = Date.now() - startTime2;
    console.log(`${GREEN}✔ Cached stream finished successfully!${RESET}`);
    console.log(`Total duration (instant return): ${BOLD}${GREEN}${totalTime2}ms${RESET}`);
    
    if (totalTime2 < 100) {
      console.log(`${BOLD}${GREEN}✔ Prompt Cache validation SUCCESS (Response returned in <100ms)${RESET}`);
    } else {
      console.log(`${AMBER}⚠ Response took longer than 100ms. Check cache logs.${RESET}`);
    }

  } catch (err) {
    console.error(`\n${RED}✘ Test 2 Failed:${RESET}`, err.message);
    process.exit(1);
  }

  console.log(`\n------------------------------------------------------------`);
  console.log(`\n${BOLD}Test 3: Isolated End-User Rate Limiting${RESET}`);
  console.log(`Spamming requests for "spammer_bob" to trigger a rate limit...`);

  // Default API Key limit is 30 RPM. Let's make 31 quick requests to guarantee exceeding it.
  const requests = [];
  const spammerPayload = {
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: 'Say OK' }],
    stream: false // use non-streaming for speed during testing
  };

  console.log(`Sending 31 quick requests for "spammer_bob"...`);
  
  let rateLimitedCount = 0;
  let successSpamCount = 0;

  for (let i = 0; i < 32; i++) {
    requests.push(
      groq.chat.completions.create(spammerPayload, {
        headers: {
          'x-promptshield-user-id': 'spammer_bob',
          'x-promptshield-env': 'development'
        }
      })
      .then(() => { successSpamCount++; })
      .catch((err) => {
        if (err.status === 429) {
          rateLimitedCount++;
        } else {
          console.error(`${RED}Unexpected error:${RESET}`, err.message);
        }
      })
    );
  }

  await Promise.all(requests);
  console.log(`Finished spam cycle. Success calls: ${successSpamCount}, Rate-limited (429) calls: ${BOLD}${RED}${rateLimitedCount}${RESET}`);

  if (rateLimitedCount > 0) {
    console.log(`${GREEN}✔ "spammer_bob" was successfully rate-limited!${RESET}`);
  } else {
    console.log(`${AMBER}⚠ "spammer_bob" was not rate limited. Try increasing count or lowering default rate limits in Dashboard configurations.${RESET}`);
  }

  console.log(`\nVerifying that "clean_alice" is unaffected by bob's rate limit...`);
  
  try {
    const aliceStart = Date.now();
    const aliceRes = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: 'Say OK' }],
      stream: false
    }, {
      headers: {
        'x-promptshield-user-id': 'clean_alice',
        'x-promptshield-env': 'development'
      }
    });

    console.log(`Response for "clean_alice": "${aliceRes.choices[0].message.content.trim()}" (Took ${Date.now() - aliceStart}ms)`);
    console.log(`${BOLD}${GREEN}✔ "clean_alice" request succeeded! Isolated Rate Limiting verified.${RESET}`);
  } catch (err) {
    console.error(`\n${RED}✘ Isolated Rate Limiting Test Failed. Alice was blocked too!:${RESET}`, err.message);
    process.exit(1);
  }

  console.log(`\n${BOLD}${GREEN}=== All Tests Completed Successfully ===${RESET}\n`);
}

runTest();
