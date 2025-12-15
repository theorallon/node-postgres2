import { input, select, confirm } from '@inquirer/prompts';
import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const client = new Client({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME
});


async function adicionarCliente() {
  try {
    const nome = await input({
      message: 'Nome:',
      validate: (v) => v.length >= 3 || 'Mínimo 3 caracteres'
    });

    const email = await input({
      message: 'Email:',
      validate: (v) => v.includes('@') || 'Email inválido'
    });

    await client.connect();
    await client.query(
      'INSERT INTO clientes (nome, email) VALUES ($1, $2)',
      [nome, email]
    );

    console.log('✅ Cliente adicionado!');
  } catch (erro) {
    console.error('❌ Erro:', erro.message);
  } finally {
    await client.end();
  }
}

async function listarClientes() {
  try {
    await client.connect();

    const resultado = await client.query(
      'SELECT id, nome, email FROM clientes ORDER BY nome'
    );

    console.log('\n📋 CLIENTES:');
    console.log('='.repeat(60));

    if (resultado.rows.length === 0) {
      console.log('Nenhum cliente cadastrado');
    } else {
      resultado.rows.forEach(cliente => {
        console.log(`[${cliente.id}] ${cliente.nome} - ${cliente.email}`);
      });
    }

    console.log('='.repeat(60));
  } catch (erro) {
    console.error('❌ Erro:', erro.message);
  } finally {
    await client.end();
  }
}


async function adicionarProduto() {
  try {
    const nome = await input({
      message: 'Nome do produto:',
      validate: (v) => v.length >= 3 || 'Mínimo 3 caracteres'
    });

    const preco = await input({
      message: 'Preço do produto:',
      validate: (v) => !isNaN(v) && v > 0 || 'Preço inválido'
    });

    const estoque = await input({
      message: 'Quantidade em estoque:',
      validate: (v) => !isNaN(v) && v >= 0 || 'Quantidade inválida'
    });

    await client.connect();
    await client.query(
      'INSERT INTO produtos (nome, preco, estoque) VALUES ($1, $2, $3)',
      [nome, preco, estoque]
    );

    console.log('✅ Produto adicionado!');
  } catch (erro) {
    console.error('❌ Erro:', erro.message);
  } finally {
    await client.end();
  }
}

async function listarProdutos() {
  try {
    await client.connect();

    const resultado = await client.query(
      'SELECT id, nome, preco, estoque FROM produtos ORDER BY nome'
    );

    console.log('\n📦 PRODUTOS:');
    console.log('='.repeat(60));

    if (resultado.rows.length === 0) {
      console.log('Nenhum produto cadastrado');
    } else {
      resultado.rows.forEach(produto => {
        console.log(`[${produto.id}] ${produto.nome} | R$ ${produto.preco.toFixed(2)} | Estoque: ${produto.estoque}`);
      });
    }

    console.log('='.repeat(60));
  } catch (erro) {
    console.error('❌ Erro:', erro.message);
  } finally {
    await client.end();
  }
}


async function criarPedido() {
  try {
    const clienteId = await input({
      message: 'ID do cliente:',
      validate: (v) => !isNaN(v) || 'ID do cliente inválido'
    });

    const produtoIds = await input({
      message: 'IDs dos produtos (separados por vírgula):',
      validate: (v) => v.split(',').every(id => !isNaN(id)) || 'IDs de produtos inválidos'
    });

    const produtoIdsArray = produtoIds.split(',').map(id => parseInt(id.trim()));

    const cliente = await client.query(
      'SELECT id FROM clientes WHERE id = $1',
      [clienteId]
    );

    if (cliente.rows.length === 0) {
      console.log('❌ Cliente não encontrado!');
      return;
    }


    const produtos = await client.query(
      'SELECT id, preco FROM produtos WHERE id = ANY($1)',
      [produtoIdsArray]
    );

    if (produtos.rows.length !== produtoIdsArray.length) {
      console.log('❌ Alguns produtos não foram encontrados!');
      return;
    }

    const total = produtos.rows.reduce((s, p) => s + Number(p.preco), 0);

    await client.query(
      'INSERT INTO pedidos (cliente_id, valor_total) VALUES ($1, $2) RETURNING id',
      [clienteId, total]
    );

    console.log('✅ Pedido criado com sucesso!');
  } catch (erro) {
    console.error('❌ Erro:', erro.message);
  } finally {
    await client.end();
  }
}


async function menu() {
  const opcao = await select({
    message: 'MENU PRINCIPAL',
    choices: [
      { name: '1. Adicionar Cliente', value: '1' },
      { name: '2. Listar Clientes', value: '2' },
      { name: '3. Adicionar Produto', value: '3' },
      { name: '4. Listar Produtos', value: '4' },
      { name: '5. Criar Pedido', value: '5' },
      { name: '6. Sair', value: '6' }
    ]
  });

  switch (opcao) {
    case '1':
      await adicionarCliente();
      break;
    case '2':
      await listarClientes();
      break;
    case '3':
      await adicionarProduto();
      break;
    case '4':
      await listarProdutos();
      break;
    case '5':
      await criarPedido();
      break;
    case '6':
      console.log('Até logo!');
      return;
  }

  await menu();
}

menu();
