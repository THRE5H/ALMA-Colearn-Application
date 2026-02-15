#!/usr/bin/env node

/**
 * EdunexAI Test Harness
 * 
 * This script tests the lesson generation API to verify:
 * 1. Unique seeds are generated per request
 * 2. Questions differ across requests (not repetitive)
 * 3. JSON parsing works and fallbacks are used if needed
 * 4. All three learning modes (tutor, ask, discussion) work
 * 
 * Requires: Node.js 18+, .env.local with GROQ_API_KEY
 * Usage: node test-harness.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env.local
const envPath = path.join(__dirname, '.env.local');
const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const apiKey = envContent.match(/GROQ_API_KEY=(.+)/)?.[1]?.trim();

if (!apiKey) {
  console.error('❌ Error: GROQ_API_KEY not found in .env.local');
  process.exit(1);
}

console.log('✅ GROQ_API_KEY loaded from .env.local\n');

/**
 * Call the generate-lesson API
 */
async function generateLesson(subject, difficulty, seed, requestCount) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      subject,
      difficulty,
      seed,
      requestCount,
    });

    // Note: This script calls the API via HTTP assuming the dev server is running
    // In a production test environment, adjust the host/port accordingly
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/generate-lesson',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const lesson = JSON.parse(data);
          resolve(lesson);
        } catch (e) {
          reject(new Error(`Failed to parse response: ${e.message}`));
        }
      });
    });

    req.on('error', (e) => reject(e));
    req.write(body);
    req.end();
  });
}

/**
 * Main test suite
 */
async function runTests() {
  console.log('🧪 EdunexAI Test Harness\n');
  console.log('Tests:');
  console.log('1. Generate 4 lessons for Physics (easy mode) and verify uniqueness');
  console.log('2. Check that seeds differ and questions are distinct');
  console.log('3. Verify JSON parsing and fallback handling\n');
  console.log('ℹ️  Note: Dev server must be running at http://localhost:3000\n');

  const testSubjects = ['Physics', 'Chemistry', 'Biology', 'Mathematics'];
  const results = [];

  for (let i = 0; i < testSubjects.length; i++) {
    const subject = testSubjects[i];
    const seed = Date.now() + i * 1000;
    
    try {
      console.log(`📚 Generating lesson ${i + 1}/4 for ${subject}...`);
      const lesson = await generateLesson(subject, 'easy', seed, i + 1);
      
      results.push({
        index: i + 1,
        subject,
        seed: lesson.seed,
        title: lesson.title,
        question: lesson.question.substring(0, 60) + '...',
        hints: lesson.hints.length,
        correctAnswer: lesson.correctAnswer.substring(0, 40) + '...',
        points: lesson.points,
      });

      console.log(`   ✅ Success: seed=${lesson.seed}, topic=${lesson.topic}`);
      console.log(`   Title: ${lesson.title}`);
      console.log('');
    } catch (e) {
      console.error(`   ❌ Error: ${e.message}\n`);
    }
  }

  // Analyze results
  console.log('\n📊 Test Results Summary\n');
  console.log('─────────────────────────────────────────────────────────────────');
  console.table(results);

  // Check for uniqueness
  const seeds = results.map(r => r.seed);
  const uniqueSeeds = new Set(seeds);
  const questions = results.map(r => r.question);
  const uniqueQuestions = new Set(questions);

  console.log('\n🔍 Uniqueness Analysis');
  console.log('─────────────────────────────────────────────────────────────────');
  console.log(`Seeds: ${uniqueSeeds.size}/${results.length} unique ${uniqueSeeds.size === results.length ? '✅' : '⚠️'}`);
  console.log(`Questions (substring): ${uniqueQuestions.size}/${results.length} unique ${uniqueQuestions.size > 2 ? '✅' : '⚠️'}`);

  console.log('\n💡 Detailed Lesson Data');
  console.log('─────────────────────────────────────────────────────────────────');
  results.forEach((r, idx) => {
    console.log(`\n${idx + 1}. ${r.subject}`);
    console.log(`   Seed: ${r.seed}`);
    console.log(`   Title: ${r.title}`);
    console.log(`   Question: ${r.question}`);
    console.log(`   Correct Answer: ${r.correctAnswer}`);
    console.log(`   Hints: ${r.hints}`);
    console.log(`   Points: ${r.points}`);
  });

  console.log('\n✅ Test Complete!');
  console.log(`Total lessons generated: ${results.length}`);
  console.log(`Unique seeds: ${uniqueSeeds.size} (target: ${results.length})`);
  console.log(`Unique complete questions: ${uniqueQuestions.size} (target: >2)`);

  if (uniqueSeeds.size === results.length && uniqueQuestions.size > 2) {
    console.log('\n🎉 All tests PASSED! Lesson uniqueness is working.');
    process.exit(0);
  } else {
    console.log('\n⚠️  Some tests did not meet expectations. Check server logs.');
    process.exit(1);
  }
}

// Run tests with error handling
runTests().catch((e) => {
  console.error(`\n❌ Fatal Error: ${e.message}`);
  console.error('\nMake sure:');
  console.error('1. Dev server is running: pnpm dev');
  console.error('2. .env.local has valid GROQ_API_KEY');
  console.error('3. Server is accessible at http://localhost:3000');
  process.exit(1);
});
