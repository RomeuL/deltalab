# DeltaLab

Laboratório web de autômatos finitos do Projeto A3. A primeira versão salva AFDs no PostgreSQL e permite editar estados, alfabeto e transições pela tabela. Inclui a definição formal e o exemplo de cadeias binárias terminadas em `1` do manual.

## Executar localmente

O projeto seleciona o Ruby 4.0.10 pelo mise e usa Rails 8.1.4.1. A configuração de desenvolvimento usa o PostgreSQL existente em `localhost:5432`, com o usuário `postgres` e o banco `deltalab_development`. A tarefa `db:prepare` cria esse banco se ele estiver ausente e executa as migrations.

1. Na pasta do projeto, instale o Ruby e as dependências.

   ```sh
   mise trust
   mise install
   mise exec -- bundle install
   ```

2. O mise carrega o `.env` local ao executar `mise exec`. Preencha `PGPASSWORD` com a senha do PostgreSQL. Para ajustar a conexão, use `PGHOST`, `PGPORT`, `PGUSER` e `DELTALAB_DATABASE` nesse arquivo. O `.env` está no `.gitignore`.

3. Prepare o banco e inicie o servidor.

   ```sh
   mise exec -- bin/rails db:prepare
   mise exec -- bin/rails server -b 127.0.0.1
   ```

4. Acesse [localhost:3000](http://localhost:3000). Abra **Cadeias terminadas em 1**, altere o destino de uma célula e clique em **Aplicar**. Volte a **Meus projetos** e reabra o exemplo para conferir a mudança.

A lista de projetos é vinculada à sessão do navegador. Remover um estado ou símbolo também remove as transições associadas.
