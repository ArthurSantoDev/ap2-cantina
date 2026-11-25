const knex = require('knex');
const knexfile = require('../../knexfile');

// usa a configuração do ambiente de desenvolvimento
const connection = knex(knexfile.development);

module.exports = connection;
