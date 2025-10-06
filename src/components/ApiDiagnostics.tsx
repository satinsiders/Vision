import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';

interface DiagnosticResult {
  test: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  details?: any;
}

export function ApiDiagnostics() {
  const [results, setResults] = useState<DiagnosticResult[]>([]);
  const [testing, setTesting] = useState(false);

  const runDiagnostics = async () => {
    setTesting(true);
    const newResults: DiagnosticResult[] = [];

    // Test 1: Check API Key
    const addResult = (result: DiagnosticResult) => {
      newResults.push(result);
      setResults([...newResults]);
    };

    addResult({ test: 'API Key', status: 'pending', message: 'Checking...' });
    const apiKey = localStorage.getItem('openai_api_key');
    
    if (!apiKey) {
      newResults[newResults.length - 1] = {
        test: 'API Key',
        status: 'error',
        message: 'No API key found in localStorage'
      };
      setResults([...newResults]);
      setTesting(false);
      return;
    }

    newResults[newResults.length - 1] = {
      test: 'API Key',
      status: 'success',
      message: `Found (${apiKey.substring(0, 10)}...)`
    };
    setResults([...newResults]);

    // Test 2: Test GPT-4o
    addResult({ test: 'GPT-4o', status: 'pending', message: 'Testing...' });
    
    try {
      const gpt4Response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [{ role: 'user', content: 'Say "test"' }],
          max_completion_tokens: 10
        })
      });

      const gpt4Data = await gpt4Response.json();

      if (gpt4Response.ok && gpt4Data.choices?.[0]?.message?.content) {
        newResults[newResults.length - 1] = {
          test: 'GPT-4o',
          status: 'success',
          message: '✅ Available and responding',
          details: gpt4Data.choices[0].message.content
        };
      } else {
        newResults[newResults.length - 1] = {
          test: 'GPT-4o',
          status: 'error',
          message: gpt4Data.error?.message || 'Unknown error',
          details: gpt4Data
        };
      }
    } catch (error: any) {
      newResults[newResults.length - 1] = {
        test: 'GPT-4o',
        status: 'error',
        message: error.message
      };
    }
    setResults([...newResults]);

    // Test 3: Test GPT-5 Codex
    addResult({ test: 'GPT-5 Codex', status: 'pending', message: 'Testing...' });
    
    try {
      const gpt5Response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-5-codex',
          messages: [{ role: 'user', content: 'Say "test"' }],
          max_completion_tokens: 10
        })
      });

      const gpt5Data = await gpt5Response.json();

      if (gpt5Response.ok && gpt5Data.choices?.[0]?.message?.content) {
        newResults[newResults.length - 1] = {
          test: 'GPT-5 Codex',
          status: 'success',
          message: '✅ Available and responding',
          details: gpt5Data.choices[0].message.content
        };
      } else {
        newResults[newResults.length - 1] = {
          test: 'GPT-5 Codex',
          status: 'error',
          message: gpt5Data.error?.message || 'Model not available',
          details: gpt5Data
        };
      }
    } catch (error: any) {
      newResults[newResults.length - 1] = {
        test: 'GPT-5 Codex',
        status: 'error',
        message: error.message
      };
    }
    setResults([...newResults]);

    // Test 4: Test Responses API
    addResult({ test: 'Responses API', status: 'pending', message: 'Testing...' });
    
    try {
      const responsesResponse = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          input: [{ role: 'user', content: 'Say "test"' }],
          max_output_tokens: 10
        })
      });

      const responsesData = await responsesResponse.json();

      if (responsesResponse.ok) {
        newResults[newResults.length - 1] = {
          test: 'Responses API',
          status: 'success',
          message: '✅ Endpoint exists',
          details: responsesData
        };
      } else if (responsesResponse.status === 404) {
        newResults[newResults.length - 1] = {
          test: 'Responses API',
          status: 'error',
          message: '❌ Endpoint not found (will use Chat Completions as fallback)',
          details: responsesData
        };
      } else {
        newResults[newResults.length - 1] = {
          test: 'Responses API',
          status: 'error',
          message: responsesData.error?.message || 'Unknown error',
          details: responsesData
        };
      }
    } catch (error: any) {
      newResults[newResults.length - 1] = {
        test: 'Responses API',
        status: 'error',
        message: error.message
      };
    }
    setResults([...newResults]);

    setTesting(false);
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>API Diagnostics</CardTitle>
        <CardDescription>
          Test your OpenAI API key and model availability
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={runDiagnostics} 
          disabled={testing}
          className="w-full"
        >
          {testing ? 'Running Tests...' : 'Run Diagnostics'}
        </Button>

        {results.length > 0 && (
          <div className="space-y-2">
            {results.map((result, index) => (
              <div 
                key={index}
                className="flex items-start gap-3 p-3 rounded-lg border bg-card"
              >
                <div className="mt-0.5">
                  {result.status === 'pending' && (
                    <AlertCircle className="h-5 w-5 text-muted-foreground animate-pulse" />
                  )}
                  {result.status === 'success' && (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  )}
                  {result.status === 'error' && (
                    <XCircle className="h-5 w-5 text-destructive" />
                  )}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{result.test}</span>
                    <Badge variant={
                      result.status === 'success' ? 'default' : 
                      result.status === 'error' ? 'destructive' : 
                      'secondary'
                    }>
                      {result.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{result.message}</p>
                  {result.details && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        View details
                      </summary>
                      <pre className="mt-2 p-2 rounded bg-muted overflow-x-auto">
                        {JSON.stringify(result.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {results.length > 0 && !testing && (
          <div className="mt-4 p-3 rounded-lg border bg-muted/50">
            <p className="text-sm font-medium mb-2">Recommendation:</p>
            {results.find(r => r.test === 'GPT-5 Codex' && r.status === 'success') ? (
              <p className="text-sm text-green-600 dark:text-green-400">
                ✅ GPT-5 Codex is available! You can use it for coding tasks.
              </p>
            ) : results.find(r => r.test === 'GPT-4o' && r.status === 'success') ? (
              <p className="text-sm text-amber-600 dark:text-amber-400">
                ⚠️ GPT-5 Codex is not available yet. Use GPT-4o for now (it works great!).
              </p>
            ) : (
              <p className="text-sm text-destructive">
                ❌ There's an issue with your API key or connection. Check your settings.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
