// server.js
const express = require('express');
const mysql = require('mysql2');
const session = require('express-session');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
const PORT = 3000;

// Config
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));
app.use(session({
    secret: 'clinica-secret-2025',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }
}));

// Banco
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'fasipe',
    database: 'topicos'
});

db.connect(err => {
    if (err) throw err;
    console.log('MySQL conectado!');
});

// Rotas

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/cadastro-usuario', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'cadastro-usuario.html'));
});

// Login
app.post('/login', (req, res) => {
    const { rg, senha } = req.body;
    db.query('SELECT * FROM usuarios WHERE rg = ?', [rg], async (err, results) => {
        if (err || results.length === 0) {
            return res.send('<script>alert("Usuário não encontrado"); window.location="/";</script>');
        }
        const user = results[0];
        if (await bcrypt.compare(senha, user.senha)) {
            req.session.user = user;
            res.redirect('/dashboard');
        } else {
            res.send('<script>alert("Senha incorreta"); window.location="/";</script>');
        }
    });
});

// Cadastro de usuário
app.post('/cadastro-usuario', async (req, res) => {
    const { nome_completo, rg, senha } = req.body;
    const hashed = await bcrypt.hash(senha, 10);
    db.query('INSERT INTO usuarios (nome_completo, rg, senha) VALUES (?, ?, ?)', 
        [nome_completo, rg, hashed], 
        (err) => {
            if (err) {
                return res.send('<script>alert("Erro: RG já cadastrado ou inválido"); window.location="/cadastro-usuario";</script>');
            }
            res.send('<script>alert("Usuário cadastrado com sucesso! Faça login."); window.location="/";</script>');
        }
    );
});

// Middleware de autenticação
function auth(req, res, next) {
    if (req.session.user) return next();
    res.redirect('/');
}

// Dashboard
app.get('/dashboard', auth, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

app.get('/pacientes', auth, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'pacientes.html'));
});

app.get('/procedimentos', auth, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'procedimentos.html'));
});

app.get('/planos', auth, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'planos.html'));
});

app.get('/agendamento', auth, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'agendamento.html'));
});

// API
app.get('/api/pacientes', auth, (req, res) => {
    db.query('SELECT id_paciente, CONCAT(NomePaciente, " ", Sobrenome) as nome FROM paciente', (err, results) => {
        res.json(results);
    });
});

app.get('/api/medicos', auth, (req, res) => {
    db.query('SELECT id_med, CONCAT(NomeMedico, " ", Sobrenome) as nome FROM medicos', (err, results) => {
        res.json(results);
    });
});

app.get('/api/procedimentos', auth, (req, res) => {
    db.query('SELECT ID, NomeProcedimento FROM procedimentos', (err, results) => {
        res.json(results);
    });
});

// Cadastro rápido
app.post('/api/cadastrar-paciente', auth, (req, res) => {
    const { nome, sobrenome, email, telefone } = req.body;
    db.query('INSERT INTO paciente (NomePaciente, Sobrenome, email, telefone) VALUES (?, ?, ?, ?)',
        [nome, sobrenome, email, telefone], (err, result) => {
            res.json({ success: !err, id: result?.insertId });
        });
});

app.post('/api/cadastrar-procedimento', auth, (req, res) => {
    const { nome, preco } = req.body;
    db.query('INSERT INTO procedimentos (NomeProcedimento, preco) VALUES (?, ?)',
        [nome, preco], (err, result) => {
            res.json({ success: !err });
        });
});

app.post('/api/cadastrar-plano', auth, (req, res) => {
    const { nome, validade } = req.body;
    db.query('INSERT INTO planosaude (NomePlano, validade) VALUES (?, ?)',
        [nome, validade], (err, result) => {
            res.json({ success: !err });
        });
});

// Agendamento
app.post('/api/agendar', auth, (req, res) => {
    const { paciente_id, medico_id, procedimento_id } = req.body;
    db.query('INSERT INTO agendamentos (id_paciente, id_medico, id_procedimento) VALUES (?, ?, ?)',
        [paciente_id, medico_id, procedimento_id], (err, result) => {
            if (err) return res.json({ success: false });
            res.json({ success: true, id: result.insertId });
        });
});

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});