
// ============================================================
// FUNÇÕES AUXILIARES
// ============================================================

// Média simples das duas notas, arredondada em 2 casas decimais:
export const calcularMedia = (aluno) => {
    return Math.round( ((aluno.nota1 + aluno.nota2) / 2) * 100 ) / 100;
}

// Regra de aprovação: média >= 6 aprova, abaixo disso reprova:
export const statusAprovacao = (media) => {
    return media >= 6 ? 'APROVADO' : 'REPROVADO';
}

// Verifica se a nota é um número entre 0 e 10:
const notaValida = (nota) => {
    return typeof nota === 'number' && Number.isFinite(nota) && nota >= 0 && nota <= 10;
}

// Valida os campos de um aluno.
// Se 'parcial' for true (usado no PUT), só valida os campos enviados.
// Retorna a mensagem de erro, ou null se estiver tudo ok.
export const validarCamposAluno = (dados, parcial = false) => {

    const { id, nome, ra, nota1, nota2 } = dados;

    if ( !parcial || id !== undefined ) {
        if ( !Number.isInteger(id) || id <= 0 ) {
            return 'O campo id deve ser um número inteiro positivo.';
        }
    }

    if ( !parcial || nome !== undefined ) {
        if ( typeof nome !== 'string' || nome.trim() === '' ) {
            return 'O campo nome deve ser um texto não vazio.';
        }
    }

    // RA: 2 letras opcionais seguidas de 4 ou 5 números (ex.: SC1234, SC99999, 11111):
    if ( !parcial || ra !== undefined ) {
        if ( typeof ra !== 'string' || !/^([A-Z]{2})?\d{4,5}$/.test(ra.trim().toUpperCase()) ) {
            return 'O campo ra deve ter 4 ou 5 números, opcionalmente precedidos de 2 letras (ex.: SC1234, 11111).';
        }
    }

    if ( !parcial || nota1 !== undefined ) {
        if ( !notaValida(nota1) ) {
            return 'O campo nota1 deve ser um número entre 0 e 10.';
        }
    }

    if ( !parcial || nota2 !== undefined ) {
        if ( !notaValida(nota2) ) {
            return 'O campo nota2 deve ser um número entre 0 e 10.';
        }
    }

    return null;
}

// Converte o :id da URL para número inteiro positivo.
// Retorna null se o id for inválido:
export const lerIdParametro = (req) => {
    const id = Number(req.params.id);
    return ( Number.isInteger(id) && id > 0 ) ? id : null;
}
