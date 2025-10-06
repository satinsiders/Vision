/**
 * Utility for comparing smart vs full prompt selection
 * Run in browser console: import('./lib/promptComparison').then(m => m.comparePrompts())
 */

import { getSmartSystemPrompt, SYSTEM_PROMPT_FULL, getSystemPrompt } from './systemPrompt-optimized';

export interface PromptComparison {
  message: string;
  fullPromptSize: number;
  fullPromptTokens: number;
  smartPromptSize: number;
  smartPromptTokens: number;
  savings: number;
  savingsPercent: string;
  selectedSections: string[];
}

/**
 * Compare prompts for different message types
 */
export function comparePrompts(testMessages?: string[]): PromptComparison[] {
  const defaultMessages = [
    "Create a todo app with React",
    "How do I deploy this to Vercel?",
    "Fix the bug in the header component",
    "Add a dark mode toggle",
    "What does this component do?",
    "Optimize the performance of the list",
    "Make the site accessible for screen readers",
    "The app is broken and showing errors",
    "Refactor the code to use better patterns",
    "Build a dashboard with charts",
  ];

  const messages = testMessages || defaultMessages;
  const results: PromptComparison[] = [];

  console.group('📊 Prompt Comparison Results');

  messages.forEach(message => {
    const fullPrompt = SYSTEM_PROMPT_FULL;
    const smartPrompt = getSmartSystemPrompt(message);

    const fullSize = fullPrompt.length;
    const smartSize = smartPrompt.length;
    const fullTokens = Math.round(fullSize / 4); // Rough estimate: 4 chars per token
    const smartTokens = Math.round(smartSize / 4);
    const savings = fullSize - smartSize;
    const savingsPercent = Math.round((savings / fullSize) * 100);

    // Extract selected sections from the smart prompt
    const selectedSections: string[] = [];
    if (smartPrompt.includes('## 🔨 BUILD Mode')) selectedSections.push('BUILD');
    if (smartPrompt.includes('## 💬 CONVERSATION Mode')) selectedSections.push('CONVERSATION');
    if (smartPrompt.includes('## 🐛 DEBUGGING')) selectedSections.push('DEBUGGING');
    if (smartPrompt.includes('## ⚡ Performance')) selectedSections.push('ADVANCED_REACT');
    if (smartPrompt.includes('## ♿ Accessibility')) selectedSections.push('ACCESSIBILITY');
    if (smartPrompt.includes('## 📋 Complete Workflow Examples')) selectedSections.push('EXAMPLES');

    results.push({
      message,
      fullPromptSize: fullSize,
      fullPromptTokens: fullTokens,
      smartPromptSize: smartSize,
      smartPromptTokens: smartTokens,
      savings,
      savingsPercent: `${savingsPercent}%`,
      selectedSections,
    });

    console.log(`\n📝 "${message.substring(0, 50)}..."`);
    console.log(`   Full:  ${Math.round(fullSize / 1024)} KB (~${fullTokens} tokens)`);
    console.log(`   Smart: ${Math.round(smartSize / 1024)} KB (~${smartTokens} tokens)`);
    console.log(`   Savings: ${savingsPercent}% (${selectedSections.join(', ')})`);
  });

  console.groupEnd();

  // Calculate averages
  const avgSavings = Math.round(
    results.reduce((sum, r) => sum + parseInt(r.savingsPercent), 0) / results.length
  );

  console.log('\n✨ Summary:');
  console.log(`   Average savings: ${avgSavings}%`);
  console.log(`   Full prompt: ~${Math.round(SYSTEM_PROMPT_FULL.length / 1024)} KB`);
  console.log(`   Smart prompts: ~${Math.round(results.reduce((s, r) => s + r.smartPromptSize, 0) / results.length / 1024)} KB avg`);

  return results;
}

/**
 * Test a specific message and show detailed breakdown
 */
export function analyzeMessage(message: string): void {
  console.group(`🔍 Analyzing: "${message}"`);

  const fullPrompt = SYSTEM_PROMPT_FULL;
  const smartPrompt = getSmartSystemPrompt(message);

  console.log('\n📊 Size Comparison:');
  console.log(`   Full prompt:  ${fullPrompt.length.toLocaleString()} chars`);
  console.log(`   Smart prompt: ${smartPrompt.length.toLocaleString()} chars`);
  console.log(`   Difference:   ${(fullPrompt.length - smartPrompt.length).toLocaleString()} chars`);

  const savingsPercent = Math.round(((fullPrompt.length - smartPrompt.length) / fullPrompt.length) * 100);
  console.log(`   Savings:      ${savingsPercent}%`);

  console.log('\n🎯 Token Estimate (4 chars/token):');
  console.log(`   Full prompt:  ~${Math.round(fullPrompt.length / 4).toLocaleString()} tokens`);
  console.log(`   Smart prompt: ~${Math.round(smartPrompt.length / 4).toLocaleString()} tokens`);
  console.log(`   Savings:      ~${Math.round((fullPrompt.length - smartPrompt.length) / 4).toLocaleString()} tokens`);

  console.log('\n💰 Cost Estimate (gpt-4o @ $2.50/1M input tokens):');
  const fullCost = (Math.round(fullPrompt.length / 4) / 1000000) * 2.50;
  const smartCost = (Math.round(smartPrompt.length / 4) / 1000000) * 2.50;
  console.log(`   Full prompt:  $${fullCost.toFixed(6)}`);
  console.log(`   Smart prompt: $${smartCost.toFixed(6)}`);
  console.log(`   Savings:      $${(fullCost - smartCost).toFixed(6)} per message`);

  console.log('\n📦 Sections Included:');
  const sections = [];
  if (smartPrompt.includes('## 🔨 BUILD Mode')) sections.push('✓ BUILD Mode');
  if (smartPrompt.includes('## 💬 CONVERSATION Mode')) sections.push('✓ CONVERSATION Mode');
  if (smartPrompt.includes('## 🐛 DEBUGGING')) sections.push('✓ DEBUGGING');
  if (smartPrompt.includes('## ⚡ Performance')) sections.push('✓ ADVANCED_REACT');
  if (smartPrompt.includes('## ♿ Accessibility')) sections.push('✓ ACCESSIBILITY');
  if (smartPrompt.includes('## 📋 Complete Workflow Examples')) sections.push('✓ EXAMPLES');
  
  sections.forEach(s => console.log(`   ${s}`));
  console.log(`   Core sections: Always included`);

  console.groupEnd();
}

/**
 * Show statistics for all pre-built prompts
 */
export function showPromptStats(): void {
  console.group('📈 Prompt Statistics');

  const prompts = {
    'Full Prompt': SYSTEM_PROMPT_FULL,
    'Build Request': getSystemPrompt({ isBuildRequest: true, includeExamples: true }),
    'Conversation': getSystemPrompt({ isConversationRequest: true }),
    'Debug': getSystemPrompt({ isBuildRequest: true, needsDebugging: true }),
    'Advanced': getSystemPrompt({ isBuildRequest: true, needsAdvancedReact: true }),
    'Accessibility': getSystemPrompt({ isBuildRequest: true, needsAccessibility: true }),
  };

  Object.entries(prompts).forEach(([name, prompt]) => {
    const size = prompt.length;
    const tokens = Math.round(size / 4);
    const savingsPercent = Math.round(((SYSTEM_PROMPT_FULL.length - size) / SYSTEM_PROMPT_FULL.length) * 100);

    console.log(`\n${name}:`);
    console.log(`   Size: ${Math.round(size / 1024)} KB`);
    console.log(`   Tokens: ~${tokens.toLocaleString()}`);
    console.log(`   Savings: ${savingsPercent}%`);
  });

  console.groupEnd();
}

// Export for global access in console
if (typeof window !== 'undefined') {
  (window as any).promptComparison = {
    compare: comparePrompts,
    analyze: analyzeMessage,
    stats: showPromptStats,
  };
  
  console.log('💡 Prompt comparison tools loaded! Try:');
  console.log('   promptComparison.compare() - Compare different message types');
  console.log('   promptComparison.analyze("your message") - Analyze a specific message');
  console.log('   promptComparison.stats() - Show all prompt statistics');
}
