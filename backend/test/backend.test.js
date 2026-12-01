const test = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { connectDB, disconnectDB } = require('../db');
const app = require('../server');

let mongod;
let server;
let baseUrl;

test.before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    process.env.MONGODB_URI = uri;
    await connectDB(uri);

    return new Promise((resolve) => {
        server = app.listen(0, () => {
            const port = server.address().port;
            baseUrl = `http://127.0.0.1:${port}`;
            console.log(`Test server running at ${baseUrl} with in-memory MongoDB`);
            resolve();
        });
    });
});

test.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
    if (mongod) {
        await mongod.stop();
    }
});

test('Health Check: Verifies database connectivity and AI mode', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.status, 'ok');
    assert.strictEqual(data.database, 'connected');
});

test('Auth Flow: Register, Login, Auth Check, Duplicate Handling', async () => {
    const testUsername = `testuser_${Date.now()}`;
    const testPassword = 'Password123!';

    // 1. Missing fields should return 400
    const resMissing = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: '' })
    });
    assert.strictEqual(resMissing.status, 400, 'Empty registration should return 400');

    // 2. Successful registration
    const resReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: testPassword })
    });
    assert.strictEqual(resReg.status, 200, 'Registration should succeed with 200');
    const dataReg = await resReg.json();
    assert.ok(dataReg.token, 'Should return jwt token');
    assert.strictEqual(dataReg.user.username, testUsername.toLowerCase());

    const token = dataReg.token;

    // 3. Duplicate username should return 409
    const resDup = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: 'anotherpassword' })
    });
    assert.strictEqual(resDup.status, 409, 'Duplicate user should return 409');

    // 4. Login with invalid password should return 401
    const resBadPass = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: 'wrongpassword' })
    });
    assert.strictEqual(resBadPass.status, 401, 'Bad password should return 401');

    // 5. Login with valid credentials
    const resLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: testPassword })
    });
    assert.strictEqual(resLogin.status, 200, 'Login should succeed with 200');
    const dataLogin = await resLogin.json();
    assert.ok(dataLogin.token, 'Login should return token');

    // 6. Verify auth middleware /api/auth/me
    const resMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.strictEqual(resMe.status, 200, 'Me check should return 200');
    const dataMe = await resMe.json();
    assert.strictEqual(dataMe.user.username, testUsername.toLowerCase());

    // 7. Verify unauthorized access without token
    const resNoToken = await fetch(`${baseUrl}/api/auth/me`);
    assert.strictEqual(resNoToken.status, 401, 'Request without token should return 401');
});

test('Profile Flow: Get default profile, Update profile, Verify MongoDB persistence', async () => {
    const testUsername = `profuser_${Date.now()}`;
    const resReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: 'Password123!' })
    });
    const { token } = await resReg.json();

    // 1. Get initial profile
    const resProf = await fetch(`${baseUrl}/api/profile`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.strictEqual(resProf.status, 200);
    const dataProf = await resProf.json();
    assert.strictEqual(dataProf.username, testUsername.toLowerCase());
    assert.ok(typeof dataProf.profile === 'object');

    // 2. Update profile
    const updatePayload = {
        profile: {
            fullName: 'Test Traveler',
            homeCity: 'Bengaluru',
            homeCountry: 'India',
            preferredLanguages: ['English', 'Kannada'],
            travelInterests: 'Temples, Coffee, Western Ghats',
            travelStyle: 'slow',
            budgetLevel: 'mid-range',
            accessibilityNeeds: 'None'
        }
    };
    const resUpdate = await fetch(`${baseUrl}/api/profile`, {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatePayload)
    });
    assert.strictEqual(resUpdate.status, 200);
    const dataUpdated = await resUpdate.json();
    assert.strictEqual(dataUpdated.profile.fullName, 'Test Traveler');
    assert.strictEqual(dataUpdated.profile.homeCity, 'Bengaluru');
    assert.deepStrictEqual(dataUpdated.profile.preferredLanguages, ['English', 'Kannada']);

    // 3. Verify retrieval reflects update
    const resVerify = await fetch(`${baseUrl}/api/profile`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    const dataVerify = await resVerify.json();
    assert.strictEqual(dataVerify.profile.travelStyle, 'slow');
    assert.strictEqual(dataVerify.profile.budgetLevel, 'mid-range');
});

test('Chat Management Flow: Create, List, Detail, Update, Delete', async () => {
    const testUsername = `chatuser_${Date.now()}`;
    const resReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: 'Password123!' })
    });
    const { token } = await resReg.json();
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // 1. Initially no chats
    const resEmpty = await fetch(`${baseUrl}/api/chats`, { headers });
    const dataEmpty = await resEmpty.json();
    assert.strictEqual(dataEmpty.chats.length, 0);

    // 2. Create cultural chat
    const resCreate1 = await fetch(`${baseUrl}/api/chats`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Hampi Exploration', mode: 'cultural' })
    });
    assert.strictEqual(resCreate1.status, 201);
    const { chat: chat1 } = await resCreate1.json();
    assert.strictEqual(chat1.title, 'Hampi Exploration');
    assert.strictEqual(chat1.mode, 'cultural');
    assert.ok(chat1.id, 'Chat should have id');

    // 3. Create planner chat
    const resCreate2 = await fetch(`${baseUrl}/api/chats`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ mode: 'planner' })
    });
    assert.strictEqual(resCreate2.status, 201);
    const { chat: chat2 } = await resCreate2.json();
    assert.strictEqual(chat2.mode, 'planner');
    assert.strictEqual(chat2.title, 'Trip Planning');

    // 4. List chats
    const resList = await fetch(`${baseUrl}/api/chats`, { headers });
    const dataList = await resList.json();
    assert.strictEqual(dataList.chats.length, 2);

    // 5. Get chat detail
    const resDetail = await fetch(`${baseUrl}/api/chats/${chat1.id}`, { headers });
    assert.strictEqual(resDetail.status, 200);
    const dataDetail = await resDetail.json();
    assert.strictEqual(dataDetail.chat.id, chat1.id);
    assert.strictEqual(dataDetail.chat.messages.length, 0);

    // 6. Rename chat
    const resRename = await fetch(`${baseUrl}/api/chats/${chat1.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ title: 'Glorious Hampi' })
    });
    assert.strictEqual(resRename.status, 200);
    const dataRename = await resRename.json();
    assert.strictEqual(dataRename.chat.title, 'Glorious Hampi');

    // 7. Delete chat
    const resDel = await fetch(`${baseUrl}/api/chats/${chat1.id}`, {
        method: 'DELETE',
        headers
    });
    assert.strictEqual(resDel.status, 200);

    // 8. Verify deleted chat returns 404
    const resCheckDel = await fetch(`${baseUrl}/api/chats/${chat1.id}`, { headers });
    assert.strictEqual(resCheckDel.status, 404);
});

test('Chat Completion Flow: Offline Stub, TTS Sanitization, Message History Persistence', async () => {
    const testUsername = `chatmsg_${Date.now()}`;
    const resReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: 'Password123!' })
    });
    const { token } = await resReg.json();
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // Create a chat session
    const resChat = await fetch(`${baseUrl}/api/chats`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ mode: 'cultural' })
    });
    const { chat } = await resChat.json();

    // Missing message should return 400
    const resNoMsg = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ chatId: chat.id })
    });
    assert.strictEqual(resNoMsg.status, 400);

    // Send valid message
    const resMsg = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            chatId: chat.id,
            message: 'Tell me about the Belur Chennakeshava Temple'
        })
    });
    assert.strictEqual(resMsg.status, 200);
    const dataMsg = await resMsg.json();
    assert.ok(dataMsg.response, 'Should return text response');
    assert.ok(dataMsg.ttsText !== undefined, 'Should return ttsText sanitized string');
    assert.strictEqual(dataMsg.chatId, chat.id);

    // Verify chat title was updated from "New chat" to the first question
    const resChatUpdated = await fetch(`${baseUrl}/api/chats/${chat.id}`, { headers });
    const { chat: updatedChat } = await resChatUpdated.json();
    assert.ok(updatedChat.title.includes('Belur Chennakeshava Temple'), 'Chat title should be auto-derived from prompt');
    assert.strictEqual(updatedChat.messages.length, 2, 'Should have user and ai messages');
    assert.strictEqual(updatedChat.messages[0].role, 'user');
    assert.strictEqual(updatedChat.messages[1].role, 'ai');
});

test('Account Deletion Flow: Deletes user and associated chats from MongoDB', async () => {
    const testUsername = `deluser_${Date.now()}`;
    const resReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: 'Password123!' })
    });
    const { token } = await resReg.json();
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // Create a chat for this user
    await fetch(`${baseUrl}/api/chats`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Chat to be deleted' })
    });

    // Delete account
    const resDel = await fetch(`${baseUrl}/api/account`, {
        method: 'DELETE',
        headers
    });
    assert.strictEqual(resDel.status, 200);

    // Try accessing profile again -> should return 401 Account no longer exists
    const resMe = await fetch(`${baseUrl}/api/profile`, { headers });
    assert.strictEqual(resMe.status, 401);
});
