/**
 * GPT-5 Connection Test Utility
 * 
 * Use this to test if GPT-5 models are accessible via your API key
 * and which endpoint (Responses API vs Chat Completions API) works.
 */

export interface TestResult {
  success: boolean;
  endpoint: string;
  model: string;
  responseStatus?: number;
  error?: string;
  details?: any;
}

/**
 * Test if Responses API works for a given model
 */
export async function testResponsesAPI(apiKey: string, model: string): Promise<TestResult> {
  const endpoint = 'https://api.openai.com/v1/responses';
  
  const requestBody = {
    model,
    input: [
      { role: 'user', content: 'Say "test successful"' }
    ],
    max_output_tokens: 100,
    stream: false
  };

  try {
    console.log('[Test] Testing Responses API with', model);
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      let error: any;
      try {
        error = JSON.parse(responseText);
      } catch {
        error = { error: { message: responseText } };
      }

      return {
        success: false,
        endpoint,
        model,
        responseStatus: response.status,
        error: error.error?.message || responseText,
        details: error
      };
    }

    let data: any;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { raw: responseText };
    }

    return {
      success: true,
      endpoint,
      model,
      responseStatus: response.status,
      details: data
    };
  } catch (error: any) {
    return {
      success: false,
      endpoint,
      model,
      error: error.message
    };
  }
}

/**
 * Test if Chat Completions API works for a given model
 */
export async function testChatCompletionsAPI(apiKey: string, model: string): Promise<TestResult> {
  const endpoint = 'https://api.openai.com/v1/chat/completions';
  
  const requestBody = {
    model,
    messages: [
      { role: 'user', content: 'Say "test successful"' }
    ],
    max_completion_tokens: 100,
    stream: false
  };

  try {
    console.log('[Test] Testing Chat Completions API with', model);
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      let error: any;
      try {
        error = JSON.parse(responseText);
      } catch {
        error = { error: { message: responseText } };
      }

      return {
        success: false,
        endpoint,
        model,
        responseStatus: response.status,
        error: error.error?.message || responseText,
        details: error
      };
    }

    let data: any;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { raw: responseText };
    }

    return {
      success: true,
      endpoint,
      model,
      responseStatus: response.status,
      details: data
    };
  } catch (error: any) {
    return {
      success: false,
      endpoint,
      model,
      error: error.message
    };
  }
}

/**
 * Test both APIs for a model and return which one works
 */
export async function testModel(apiKey: string, model: string): Promise<{
  model: string;
  responsesAPI: TestResult;
  chatCompletionsAPI: TestResult;
  recommendation: string;
}> {
  console.log(`\n=== Testing ${model} ===\n`);
  
  const responsesResult = await testResponsesAPI(apiKey, model);
  const chatCompletionsResult = await testChatCompletionsAPI(apiKey, model);

  let recommendation: string;
  if (responsesResult.success) {
    recommendation = 'Use Responses API - it works!';
  } else if (chatCompletionsResult.success) {
    recommendation = 'Use Chat Completions API - Responses API not available';
  } else {
    recommendation = 'Model not accessible - check API key and model availability';
  }

  console.log('\nResponses API:', responsesResult.success ? '✅' : '❌', responsesResult.error || 'Success');
  console.log('Chat Completions API:', chatCompletionsResult.success ? '✅' : '❌', chatCompletionsResult.error || 'Success');
  console.log('Recommendation:', recommendation);

  return {
    model,
    responsesAPI: responsesResult,
    chatCompletionsAPI: chatCompletionsResult,
    recommendation
  };
}

/**
 * Test all GPT-5 models
 */
export async function testAllGPT5Models(apiKey: string): Promise<void> {
  const models = ['gpt-5-codex', 'gpt-5-mini', 'gpt-5-nano'];
  
  console.log('🧪 Testing GPT-5 Model Availability\n');
  console.log('This will test which models are available and which API endpoint works.\n');

  for (const model of models) {
    await testModel(apiKey, model);
  }

  console.log('\n✅ Testing complete! Check results above.');
}

/**
 * Browser console helper
 * Usage: Open console and run:
 * 
 * import { testAllGPT5Models } from './lib/testGPT5Connection';
 * testAllGPT5Models('your-api-key-here');
 */
