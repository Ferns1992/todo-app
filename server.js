const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 4040;
const DATA_FILE = path.join(__dirname, 'data', 'todos.json');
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

function readTodos() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeTodos(todos) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2));
}

app.post('/api/auth/register', (req, res) => {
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

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const userData = readUsers();
  
  const user = userData.users.find(u => u.username === username && u.password === password);
  if (user) {
    res.json({ success: true });
  } else {
    res.json({ success: false, message: 'Invalid username or password' });
  }
});

app.get('/api/todos', (req, res) => {
  res.json(readTodos());
});

app.post('/api/todos', (req, res) => {
  const todos = readTodos();
  const { text, completed } = req.body;
  if (text) {
    todos.push({ text, completed: completed || false });
    writeTodos(todos);
  }
  res.json(todos);
});

app.put('/api/todos/:index', (req, res) => {
  const todos = readTodos();
  const index = parseInt(req.params.index);
  if (todos[index]) {
    if (req.body.text !== undefined) todos[index].text = req.body.text;
    if (req.body.completed !== undefined) todos[index].completed = req.body.completed;
    writeTodos(todos);
  }
  res.json(todos);
});

app.delete('/api/todos/:index', (req, res) => {
  const todos = readTodos();
  const index = parseInt(req.params.index);
  if (todos[index]) {
    todos.splice(index, 1);
    writeTodos(todos);
  }
  res.json(todos);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
