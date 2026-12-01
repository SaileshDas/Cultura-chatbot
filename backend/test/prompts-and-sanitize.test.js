const test = require('node:test');
const assert = require('node:assert/strict');
const { culturalPrompt, getPlannerPrompt } = require('../prompts');

test('Prompt Templates: Cultural Prompt and Planner Prompt generation', () => {
    assert.ok(culturalPrompt.length > 50, 'Cultural prompt should be defined and informative');
    assert.ok(culturalPrompt.includes('Karnataka'), 'Cultural prompt should mention Karnataka');

    // Planner prompt with empty profile
    const emptyProfilePrompt = getPlannerPrompt({});
    assert.ok(emptyProfilePrompt.toLowerCase().includes('travel planner'), 'Should have Travel Planner identity');
    assert.ok(emptyProfilePrompt.includes('Karnataka'), 'Should focus on Karnataka');

    // Planner prompt with populated profile
    const profile = {
        fullName: 'Asha Rao',
        homeCity: 'Mysuru',
        preferredLanguages: ['Kannada', 'English'],
        travelInterests: 'Hoysala architecture and coffee estates',
        travelStyle: 'slow',
        budgetLevel: 'premium',
        accessibilityNeeds: 'Wheelchair access preferred'
    };
    const populatedPrompt = getPlannerPrompt(profile);
    assert.ok(populatedPrompt.includes('Asha Rao'));
    assert.ok(populatedPrompt.includes('Mysuru'));
    assert.ok(populatedPrompt.includes('Hoysala architecture and coffee estates'));
    assert.ok(populatedPrompt.includes('slow'));
    assert.ok(populatedPrompt.includes('premium'));
    assert.ok(populatedPrompt.includes('Wheelchair access preferred'));
});
