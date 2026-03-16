const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 4040;
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function readUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      const defaultUsers = { users: [{ username: 'admin', password: 'admin' }] };
      fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
      return defaultUsers;
    }
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return { users: [] };
  }
}

function writeUsers(data) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
}

function getTodosFile(username) {
  return path.join(__dirname, 'data', `todos_${username}.json`);
}

function readTodos(username) {
  try {
    const file = getTodosFile(username);
    if (!fs.existsSync(file)) {
      return [];
    }
    const data = fs.readFileSync(file, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeTodos(username, todos) {
  const file = getTodosFile(username);
  fs.writeFileSync(file, JSON.stringify(todos, null, 2));
}

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const userData = readUsers();
  
  const user = userData.users.find(u => u.username === username && u.password === password);
  if (user) {
    res.json({ success: true, isAdmin: username === 'admin' });
  } else {
    res.json({ success: false, message: 'Invalid username or password' });
  }
});

app.get('/api/users', (req, res) => {
  const userData = readUsers();
  const users = userData.users.map(u => u.username);
  res.json({ users });
});

app.post('/api/users', (req, res) => {
  const { username, password } = req.body;
  const userData = readUsers();
  
  if (!username || !password) {
    return res.json({ success: false, message: 'Please fill in all fields' });
  }
  
  const existingUser = userData.users.find(u => u.username === username);
  if (existingUser) {
    return res.json({ success: false, message: 'Username already exists' });
  }
  
  userData.users.push({ username, password });
  writeUsers(userData);
  res.json({ success: true });
});

app.delete('/api/users/:username', (req, res) => {
  const userData = readUsers();
  const username = req.params.username;
  
  if (username === 'admin') {
    return res.json({ success: false, message: 'Cannot delete admin' });
  }
  
  const index = userData.users.findIndex(u => u.username === username);
  if (index !== -1) {
    userData.users.splice(index, 1);
    writeUsers(userData);
    
    const todoFile = getTodosFile(username);
    if (fs.existsSync(todoFile)) {
      fs.unlinkSync(todoFile);
    }
  }
  res.json({ success: true });
});

app.get('/api/todos', (req, res) => {
  const username = req.query.user;
  if (!username) {
    return res.json([]);
  }
  res.json(readTodos(username));
});

app.post('/api/todos', (req, res) => {
  const { username, text, completed } = req.body;
  if (!username || !text) {
    return res.json([]);
  }
  const todos = readTodos(username);
  todos.push({ text, completed: completed || false });
  writeTodos(username, todos);
  res.json(todos);
});

app.put('/api/todos/:index', (req, res) => {
  const username = req.query.user;
  const index = parseInt(req.params.index);
  if (!username) {
    return res.json([]);
  }
  const todos = readTodos(username);
  if (todos[index]) {
    if (req.body.text !== undefined) todos[index].text = req.body.text;
    if (req.body.completed !== undefined) todos[index].completed = req.body.completed;
    writeTodos(username, todos);
  }
  res.json(todos);
});

app.delete('/api/todos/:index', (req, res) => {
  const username = req.query.user;
  const index = parseInt(req.params.index);
  if (!username) {
    return res.json([]);
  }
  const todos = readTodos(username);
  if (todos[index]) {
    todos.splice(index, 1);
    writeTodos(username, todos);
  }
  res.json(todos);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
