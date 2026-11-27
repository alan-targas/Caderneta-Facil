# Caderneta Fácil — Backend

API REST em **Node.js + Express** para gerenciamento de alunos e notas, com autenticação **JWT**.
Os dados ficam em arrays em memória e voltam ao estado inicial sempre que o servidor reinicia.

Projeto acadêmico — IFSP · PRW2.

## Estrutura

```
Caderneta_facil_BACKEND/
├── .env                     # JWT_SECRET e PORT
├── server.js                # Servidor, "banco de dados", rotas e middleware JWT
└── utils/
    └── funcoesAuxiliares.js # Média, status de aprovação e validações
```

## Como executar

```bash
cd Caderneta_facil_BACKEND
npm install
npm start          # ou: npm run dev
```

Servidor em `http://localhost:3000`.

## Dados do aluno

| Campo | Tipo | Regra |
|---|---|---|
| `id` | inteiro | Positivo, único, informado na criação e imutável |
| `nome` | string | Não vazio |
| `ra` | string | Único; 4 ou 5 números, opcionalmente precedidos de 2 letras (ex.: `SC1234`, `11111`) |
| `nota1` | número | Entre 0 e 10 |
| `nota2` | número | Entre 0 e 10 |

**Aprovação:** `media = (nota1 + nota2) / 2` → `media >= 6` = **APROVADO**, senão **REPROVADO**.

O servidor já inicia com 5 alunos mockados: Asdrubal (1), Lupita (2), Zoroastro (3), Maico Jerso (9) e Dieimes Bom De (5).

## Autenticação

1. `POST /register` cria o usuário. A senha é salva como hash **bcrypt**.
2. `POST /login` valida usuário e senha e retorna um **JWT** (HS256, válido por **1 hora**).
3. Toda rota `/alunos` exige o header `Authorization: Bearer <token>`.

| Falha | Status |
|---|---|
| Token ausente ou fora do formato `Bearer` | 401 |
| Token expirado | 401 |
| Token inválido | 403 |

## Rotas

| Método | Rota | Token | Descrição |
|---|---|:---:|---|
| POST | `/register` | | Cria usuário `{ username, password }` |
| POST | `/login` | | Retorna `{ message, token }` |
| GET | `/alunos` | ✔ | Todos os dados de todos os alunos |
| GET | `/alunos/:id` | ✔ | Dados de um aluno |
| GET | `/alunos/medias` | ✔ | `[{ nome, media }]` |
| GET | `/alunos/aprovados` | ✔ | `[{ nome, status }]` |
| POST | `/alunos` | ✔ | Cria aluno `{ id, nome, ra, nota1, nota2 }` |
| PUT | `/alunos/:id` | ✔ | Altera apenas os campos enviados |
| DELETE | `/alunos/:id` | ✔ | Remove o aluno |

Todas as respostas são em JSON. As mensagens seguem o formato `{ "message": "Aluno não encontrado" }`.

## Estado do projeto

**Concluído.**

**Limitações: os dados não são persistidos e não há perfis de acesso.**