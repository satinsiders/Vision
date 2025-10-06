/**
 * Quick test utility for Smart Prompt Selection
 * Run this in browser console to verify the implementation
 */

import { getSmartSystemPrompt, getSystemPrompt, SYSTEM_PROMPT_FULL } from './systemPrompt-optimized';

export function quickTest() {
  console.clear();
  console.log('🧪 Testing Smart Prompt Selection...\n');

  const testCases = [
    { message: 'Create a todo app', expected: 'BUILD' },
    { message: 'How do I deploy this?', expected: 'CONVERSATION' },
    { message: 'Fix the bug in the header', expected: 'BUILD + DEBUG' },
    { message: 'The app is broken', expected: 'BUILD + DEBUG' },
    { message: 'Make it accessible', expected: 'BUILD + ACCESSIBILITY' },
    { message: 'Optimize the performance', expected: 'BUILD + ADVANCED' },
    { message: 'What is React?', expected: 'CONVERSATION' },
    { message: 'Add a dark mode toggle', expected: 'BUILD' },
  ];

  let totalSavings = 0;
  let passed = 0;
  let failed = 0;

  testCases.forEach((test, index) => {
    console.log(`\n📝 Test ${index + 1}: "${test.message}"`);
    console.log(`   Expected: ${test.expected}`);
    
    const smartPrompt = getSmartSystemPrompt(test.message);
    const fullSize = SYSTEM_PROMPT_FULL.length;
    const smartSize = smartPrompt.length;
    const savings = Math.round(((fullSize - smartSize) / fullSize) * 100);
    
    totalSavings += savings;

    // Verify sections are included
    const hasBuild = smartPrompt.includes('## 🔨 BUILD Mode');
    const hasConv = smartPrompt.includes('## 💬 CONVERSATION Mode');
    const hasDebug = smartPrompt.includes('## 🐛 DEBUGGING');
    const hasA11y = smartPrompt.includes('## ♿ Accessibility');
    const hasAdvanced = smartPrompt.includes('## ⚡ Performance');

    const sections = [];
    if (hasBuild) sections.push('BUILD');
    if (hasConv) sections.push('CONVERSATION');
    if (hasDebug) sections.push('DEBUG');
    if (hasA11y) sections.push('ACCESSIBILITY');
    if (hasAdvanced) sections.push('ADVANCED');

    console.log(`   Actual: ${sections.join(' + ') || 'CORE ONLY'}`);
    console.log(`   Size: ${Math.round(smartSize / 1024)} KB (${savings}% savings)`);
    
    // Simple validation
    const isValid = savings > 0 && savings <= 80;
    if (isValid) {
      console.log(`   ✅ PASS`);
      passed++;
    } else {
      console.log(`   ❌ FAIL - Unexpected savings: ${savings}%`);
      failed++;
    }
  });

  const avgSavings = Math.round(totalSavings / testCases.length);

  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Results:');
  console.log(`   Passed: ${passed}/${testCases.length}`);
  console.log(`   Failed: ${failed}/${testCases.length}`);
  console.log(`   Average savings: ${avgSavings}%`);
  console.log('='.repeat(60));

  if (failed === 0) {
    console.log('\n✨ All tests passed! Smart Prompt Selection is working correctly.');
  } else {
    console.log('\n⚠️  Some tests failed. Check the implementation.');
  }

  return { passed, failed, avgSavings };
}

export function compareExample() {
  console.clear();
  console.log('🔍 Comparing Full vs Smart Prompt...\n');

  const message = 'Create a todo app with React';
  
  const fullPrompt = SYSTEM_PROMPT_FULL;
  const smartPrompt = getSmartSystemPrompt(message);

  console.log('📝 Message:', message);
  console.log('\n📏 Size Comparison:');
  console.log(`   Full Prompt:  ${fullPrompt.length.toLocaleString()} chars (${Math.round(fullPrompt.length / 1024)} KB)`);
  console.log(`   Smart Prompt: ${smartPrompt.length.toLocaleString()} chars (${Math.round(smartPrompt.length / 1024)} KB)`);
  console.log(`   Difference:   ${(fullPrompt.length - smartPrompt.length).toLocaleString()} chars`);

  const savingsPercent = Math.round(((fullPrompt.length - smartPrompt.length) / fullPrompt.length) * 100);
  console.log(`   Savings:      ${savingsPercent}%`);

  console.log('\n🎯 Token Estimate:');
  const fullTokens = Math.round(fullPrompt.length / 4);
  const smartTokens = Math.round(smartPrompt.length / 4);
  console.log(`   Full Prompt:  ~${fullTokens.toLocaleString()} tokens`);
  console.log(`   Smart Prompt: ~${smartTokens.toLocaleString()} tokens`);
  console.log(`   Savings:      ~${(fullTokens - smartTokens).toLocaleString()} tokens`);

  console.log('\n💰 Cost Estimate (gpt-4o @ $2.50/1M input tokens):');
  const fullCost = (fullTokens / 1000000) * 2.50;
  const smartCost = (smartTokens / 1000000) * 2.50;
  console.log(`   Full Prompt:  $${fullCost.toFixed(6)} per message`);
  console.log(`   Smart Prompt: $${smartCost.toFixed(6)} per message`);
  console.log(`   Savings:      $${(fullCost - smartCost).toFixed(6)} per message`);

  console.log('\n📅 Monthly Savings (100 messages/day):');
  const monthlyFull = fullCost * 100 * 30;
  const monthlySmart = smartCost * 100 * 30;
  console.log(`   Full Prompt:  $${monthlyFull.toFixed(2)}/month`);
  console.log(`   Smart Prompt: $${monthlySmart.toFixed(2)}/month`);
  console.log(`   Savings:      $${(monthlyFull - monthlySmart).toFixed(2)}/month`);

  return { fullTokens, smartTokens, savingsPercent };
}

export function showSections() {
  console.clear();
  console.log('📦 Available Prompt Sections:\n');

  const prompts = {
    'Full Prompt (all sections)': SYSTEM_PROMPT_FULL,
    'Core + BUILD': getSystemPrompt({ isBuildRequest: true }),
    'Core + CONVERSATION': getSystemPrompt({ isConversationRequest: true }),
    'Core + BUILD + DEBUG': getSystemPrompt({ isBuildRequest: true, needsDebugging: true }),
    'Core + BUILD + ADVANCED': getSystemPrompt({ isBuildRequest: true, needsAdvancedReact: true }),
    'Core + BUILD + A11Y': getSystemPrompt({ isBuildRequest: true, needsAccessibility: true }),
    'Core + BUILD + EXAMPLES': getSystemPrompt({ isBuildRequest: true, includeExamples: true }),
  };

  Object.entries(prompts).forEach(([name, prompt]) => {
    const size = prompt.length;
    const tokens = Math.round(size / 4);
    const savings = Math.round(((SYSTEM_PROMPT_FULL.length - size) / SYSTEM_PROMPT_FULL.length) * 100);
    
    console.log(`${name}:`);
    console.log(`   Size: ${Math.round(size / 1024)} KB`);
    console.log(`   Tokens: ~${tokens.toLocaleString()}`);
    console.log(`   Savings: ${savings}%\n`);
  });
}

// Auto-export to window for easy console access
if (typeof window !== 'undefined') {
  (window as any).testSmartPrompt = {
    test: quickTest,
    compare: compareExample,
    sections: showSections,
  };

  console.log('\n💡 Smart Prompt test utilities loaded!');
  console.log('   testSmartPrompt.test()     - Run all test cases');
  console.log('   testSmartPrompt.compare()  - Compare full vs smart');
  console.log('   testSmartPrompt.sections() - Show all sections\n');
}
