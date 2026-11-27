
import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import {
    calcularMedia,
    statusAprovacao,
    validarCamposAluno,
    lerIdParametro
} from "./utils/funcoesAuxiliares.js";

dotenv.config();

// Sem a chave secreta não é possível assinar nem validar tokens:
if ( !process.env.JWT_SECRET ) {
    console.error('ERRO: variável JWT_SECRET não definida no arquivo .env');
    process.exit(1);
}

// Porta do servidor (definida no .env ou 3000 por padrão):
const PORT = process.env.PORT || 3000;

// Cria o aplicativo express:
const app = express();

// Middleware express.json() que vai ser aplicado
// em todas as rotas:
app.use( express.json() );


// ============================================================
// "BANCO DE DADOS" (arrays em memória)
// ============================================================

// Array para simular a tabela de usuários:
const users = [

];

// Array para simular a tabela de alunos (já com dados mockados):
// { id, nome, ra, nota1, nota2 }
const alunos = [
    { id: 1, nome: 'Asdrubal',       ra: '11111',   nota1: 8.5, nota2: 9.5 },
    { id: 2, nome: 'Lupita',         ra: '22222',   nota1: 10,  nota2: 9.5 },
    { id: 3, nome: 'Zoroastro',      ra: '33333',   nota1: 3,   nota2: 4   },
    { id: 9, nome: 'Maico Jerso',    ra: 'SC99999', nota1: 6,   nota2: 8.8 },
    { id: 5, nome: 'Dieimes Bom De', ra: 'RO15235', nota1: 7,   nota2: 2   }
];


// ============================================================
// ROTAS PÚBLICAS (AUTENTICAÇÃO)
// ============================================================

// Rota register, para criar o usuário:

app.post('/register', async(req,res) => {

    const { username, password } = req.body ?? {};

    if ( typeof username !== 'string' || username.trim() === '' ||
         typeof password !== 'string' || password === '' ) {
        return res.status(400).json({ message: 'Informe username e password.' });
    }

    // Não permite dois usuários com o mesmo username:
    if ( users.find( user => user.username === username ) ) {
        return res.status(409).json({ message: 'Usuário já cadastrado.' });
    }

    const hashedPassword = await bcrypt.hash(password,10);

    users.push( {username, password: hashedPassword} );
    console.log('Usuário registrado: ' + username);

    res.status(201).json({ message: 'Usuário registrado com sucesso!' });

});

// Rota login, para retornar o jwt:

app.post('/login', async(req,res) => {

    const { username, password } = req.body ?? {};

    if ( typeof username !== 'string' || typeof password !== 'string' ) {
        return res.status(400).json({ message: 'Informe username e password.' });
    }

    // Procurar o usuário e senha na "base de dados":
    const user = users.find( user => user.username === username );

    // Se não achou, ou a senha decriptografada não é a correta,
    // retorna erro:

    if ( !user || !( await bcrypt.compare(password, user.password) ) ) {

        return res.status(401).json({ message: 'Login incorreto!' });
    }

    // Se está tudo ok, crie e retorna o jwt:

    const token = jwt.sign(
        { username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: '1h', algorithm: 'HS256' }
    );

    console.log('Login efetuado pelo usuário ' + user.username);
    res.json({ message: 'Login efetuado com sucesso!', token });

});


// ============================================================
// MIDDLEWARE DE AUTENTICAÇÃO JWT
// ============================================================

// O token vem no 'authorization header', na forma
// Bearer blablabla.
// Vamos quebrar no espaço e pegar o elemento [1] (o token).

const authenticateJWT = (req, res, next) => {

    const authHeader = req.header('Authorization');

    let token;

    if (authHeader) {
        const parts = authHeader.split(' ');
        if (parts.length === 2 && parts[0] === 'Bearer') {
            token = parts[1];
        }
    }

    if (!token) {
        return res.status(401).json({ message: 'Acesso negado. Token não fornecido.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }, (err, user) => {

        if (err) {

            if (err.name === 'TokenExpiredError') {
                return res.status(401).json({ message: 'Acesso negado. Token expirado.' });
            } else if (err.name === 'JsonWebTokenError') {
                return res.status(403).json({ message: 'Acesso negado. Token inválido.' });
            } else {
                return res.status(403).json({ message: 'Acesso negado. Erro na verificação do token.' });
            }
        }

        req.user = user;
        next();
    });
}

// Aplica o middleware em todas as rotas que começam com /alunos:
app.use('/alunos', authenticateJWT);


// ============================================================
// ROTAS DE ALUNOS (PROTEGIDAS)
// ============================================================

// IMPORTANTE: /alunos/medias e /alunos/aprovados precisam vir
// ANTES de /alunos/:id, senão o express entende "medias" como um id.

// Retorna todos os dados de todos os alunos:

app.get('/alunos', (req,res) => {
    res.json(alunos);
});

// Retorna nome e média de todos os alunos:

app.get('/alunos/medias', (req,res) => {

    const medias = alunos.map( aluno => ({
        nome: aluno.nome,
        media: calcularMedia(aluno)
    }));

    res.json(medias);
});

// Retorna nome e status de aprovação de todos os alunos:

app.get('/alunos/aprovados', (req,res) => {

    const aprovados = alunos.map( aluno => ({
        nome: aluno.nome,
        status: statusAprovacao( calcularMedia(aluno) )
    }));

    res.json(aprovados);
});

// Retorna os dados de um aluno específico:

app.get('/alunos/:id', (req,res) => {

    const id = lerIdParametro(req);
    if ( id === null ) {
        return res.status(400).json({ message: 'ID inválido.' });
    }

    const aluno = alunos.find( aluno => aluno.id === id );
    if ( !aluno ) {
        return res.status(404).json({ message: 'Aluno não encontrado' });
    }

    res.json(aluno);
});

// Cria um novo aluno (o id é informado pelo cliente):

app.post('/alunos', (req,res) => {

    const dados = req.body ?? {};

    const obrigatorios = ['id', 'nome', 'ra', 'nota1', 'nota2'];
    const faltando = obrigatorios.filter( campo => dados[campo] === undefined );

    if ( faltando.length > 0 ) {
        return res.status(400).json({ message: 'Campos obrigatórios ausentes: ' + faltando.join(', ') });
    }

    const erro = validarCamposAluno(dados);
    if ( erro ) {
        return res.status(400).json({ message: erro });
    }

    const ra = dados.ra.trim().toUpperCase();

    if ( alunos.find( aluno => aluno.id === dados.id ) ) {
        return res.status(409).json({ message: 'Já existe um aluno com este id.' });
    }

    if ( alunos.find( aluno => aluno.ra === ra ) ) {
        return res.status(409).json({ message: 'Já existe um aluno com este ra.' });
    }

    const aluno = {
        id: dados.id,
        nome: dados.nome.trim(),
        ra,
        nota1: dados.nota1,
        nota2: dados.nota2
    };

    alunos.push(aluno);
    console.log(`Aluno ${aluno.id} cadastrado por ${req.user.username}`);

    res.status(201).json({ message: 'Aluno cadastrado com sucesso!', aluno });
});

// Altera os dados de um aluno (apenas os campos enviados):

app.put('/alunos/:id', (req,res) => {

    const id = lerIdParametro(req);
    if ( id === null ) {
        return res.status(400).json({ message: 'ID inválido.' });
    }

    const aluno = alunos.find( aluno => aluno.id === id );
    if ( !aluno ) {
        return res.status(404).json({ message: 'Aluno não encontrado' });
    }

    const dados = req.body ?? {};

    // O id é a chave do aluno, então não pode ser trocado:
    if ( dados.id !== undefined && dados.id !== id ) {
        return res.status(400).json({ message: 'O id não pode ser alterado.' });
    }

    const editaveis = ['nome', 'ra', 'nota1', 'nota2'];
    if ( !editaveis.some( campo => dados[campo] !== undefined ) ) {
        return res.status(400).json({ message: 'Informe ao menos um campo para alterar: ' + editaveis.join(', ') });
    }

    const erro = validarCamposAluno(dados, true);
    if ( erro ) {
        return res.status(400).json({ message: erro });
    }

    if ( dados.ra !== undefined ) {
        const ra = dados.ra.trim().toUpperCase();

        if ( alunos.find( outro => outro.ra === ra && outro.id !== id ) ) {
            return res.status(409).json({ message: 'Já existe um aluno com este ra.' });
        }

        aluno.ra = ra;
    }

    if ( dados.nome !== undefined ) aluno.nome = dados.nome.trim();
    if ( dados.nota1 !== undefined ) aluno.nota1 = dados.nota1;
    if ( dados.nota2 !== undefined ) aluno.nota2 = dados.nota2;

    console.log(`Aluno ${id} alterado por ${req.user.username}`);

    res.json({ message: 'Aluno atualizado com sucesso!', aluno });
});

// Apaga os dados de um aluno:

app.delete('/alunos/:id', (req,res) => {

    const id = lerIdParametro(req);
    if ( id === null ) {
        return res.status(400).json({ message: 'ID inválido.' });
    }

    const indice = alunos.findIndex( aluno => aluno.id === id );
    if ( indice === -1 ) {
        return res.status(404).json({ message: 'Aluno não encontrado' });
    }

    const [aluno] = alunos.splice(indice, 1);
    console.log(`Aluno ${id} removido por ${req.user.username}`);

    res.json({ message: 'Aluno removido com sucesso!', aluno });
});


// ============================================================
// TRATAMENTO DE ROTAS INEXISTENTES E ERROS
// ============================================================

// Qualquer rota não definida acima cai aqui:
app.use( (req,res) => {
    res.status(404).json({ message: 'Rota não encontrada.' });
});

// Middleware de erro (precisa ter os 4 parâmetros):
app.use( (err, req, res, next) => {

    // JSON mal formatado no corpo da requisição:
    if ( err.type === 'entity.parse.failed' ) {
        return res.status(400).json({ message: 'JSON inválido no corpo da requisição.' });
    }

    console.error(err);
    res.status(500).json({ message: 'Erro interno do servidor.' });
});


app.listen( PORT,

    () => {
        console.log(`Servidor ativo na porta ${PORT} e aguardando requisições...`);
    }
);
