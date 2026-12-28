# Kit Comercial — Pet Center Marília & Proposta de Freelance

> Substitua `https://viniciusulpicio.github.io/petcenter-marilia/` pela URL publicada antes de enviar.

---

## 1. Mensagem curta de WhatsApp para o Pet Center Marília

Olá, pessoal do Pet Center Marília! Tudo bem?

Pesquisando o trabalho de vocês no Google, reparei que o link do perfil hoje manda direto para o Instagram e o site antigo de 2021 ficou desatualizado. Como trabalho com desenvolvimento web aqui na região, montei um protótipo já com a marca de vocês para mostrar como daria para resolver isso sem complicação:

https://viniciusulpicio.github.io/petcenter-marilia/

Nele já estão estruturados os dados reais da clínica com o Dr. Diego Fuzzo (CRMV-SP 27211), os serviços de clínica, vacinação, banho e tosa com pacotes e Táxi Dog, pedidos de produtos do Pet Shop com delivery direto pelo WhatsApp, agendamento rápido para a recepção e um sistema exclusivo de exames e laudos veterinários online (onde o tutor consulta o resultado pelo protocolo e a equipe emite o laudo em A4/PDF com referências automáticas por espécie e idade).

Se fizer sentido para vocês, posso apresentar em 10 minutos ou ajustar o que precisarem para colocar no ar.

---

## 2. Proposta técnica para a vaga de freelance

Olá! Seguem os detalhes técnicos, o prazo e um protótipo funcional que montei especificamente para este projeto de emissão de laudos veterinários.

### Tecnologia sugerida para a versão de produção

Para rodar em produção com estabilidade e manutenção simples, sugiro duas opções de stack (ambas com entrega integral do código-fonte e propriedade exclusiva do contratante):

- **Opção recomendada:** React + TypeScript no frontend, Node.js (Express ou Fastify) na API e PostgreSQL no banco de dados. A geração do PDF acontece no servidor (via Playwright/Puppeteer ou biblioteca dedicada), garantindo que o laudo A4 saia idêntico em qualquer navegador ou celular.
- **Alternativa (caso já tenham hospedagem PHP):** Laravel (PHP 8.3) + MySQL, com frontend em Blade/Inertia ou React.

Nos dois cenários, o sistema inclui autenticação segura com hash de senha e níveis de permissão (patologista, veterinário e recepção), backup diário do banco e registro imutável do laudo emitido (alterar uma faixa de referência no futuro não modifica laudos antigos).

### Prazo estimado (3 a 4 semanas)

- **Semana 1 — Base, autenticação e cadastros:** modelagem do banco de dados, login com controle de acesso e CRUD completo de tutores, pacientes (com cálculo automático de idade e faixa etária) e veterinários solicitantes.
- **Semana 2 — Banco de referências e motor clínico:** cadastro editável de exames e faixas de referência por espécie (canino/felino) e faixa etária (filhote, adulto, idoso), além da tela de emissão com alertas visuais de valores fora da faixa.
- **Semana 3 — PDF no servidor, envio e histórico:** geração do PDF A4 com cabeçalho e assinatura digitalizada do CRMV, link público de consulta por protocolo, atalho de envio por WhatsApp e histórico com busca por animal, tutor, veterinário ou período.
- **Semana 4 — Testes, homologação e entrega:** validação com a equipe da clínica, ajustes finos de layout de impressão, deploy no servidor escolhido pelo contratante e entrega completa do repositório e da documentação.

### Portfólio e protótipo navegável

Montei um protótipo interativo já atendendo aos 5 requisitos descritos na vaga (cadastros integrados, banco de referências editável por espécie e idade, cálculo automático de faixa etária com alertas, emissão de laudo A4/PDF com link público e histórico pesquisável):

- **Link do protótipo:** https://viniciusulpicio.github.io/petcenter-marilia/
- **Acesso interno:** clique em "Área Veterinária" (ou acesse `https://viniciusulpicio.github.io/petcenter-marilia/#/login`) e use o botão de entrada demonstrativa para testar cadastros, referências, emissão e histórico sem precisar criar conta.

Se quiser alinhar detalhes do escopo ou ver algum exame específico que vocês mais emitem, fico à disposição para conversar hoje ainda.
