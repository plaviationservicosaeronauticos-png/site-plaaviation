# Catálogo do WhatsApp (+55 19 99973-7700)

O catálogo que aparece no WhatsApp da P.L.A é o **"P.L.A Aviation — Aeronaves (WhatsApp)"**
(ID 2308993856314450, portfólio "P.L.A Aviation Atendimento"). A Meta lê automaticamente,
**de hora em hora**, este arquivo do site:

- Feed: `public/wa-catalogo/feed.csv` → https://www.plaaviation.com.br/wa-catalogo/feed.csv
- Fotos: `public/wa-catalogo/<id>.jpg` → https://www.plaaviation.com.br/wa-catalogo/<id>.jpg

## Colunas do feed.csv (não mudar a ordem nem os nomes)
`id,title,description,availability,condition,price,link,image_link,brand`

- `id`: identificador fixo do item, em minúsculas com hífens (ex.: `baron-g58-2008`). **Nunca trocar o id de um item existente** (a Meta trataria como outro produto).
- `title`: nome curto (ex.: `Baron G58 2008`).
- `description`: `<title> · <categoria>. <destaques>. Ficha técnica completa e fotos: peça pelo WhatsApp (19) 99973-7700.`
- `availability`: `in stock` (à venda) ou `out of stock` (vendido/reservado).
- `condition`: `used`.
- `price`: valor com duas casas e moeda, sem pontos de milhar: `6500000.00 BRL` ou `1450000.00 USD`.
- `link`: `https://www.plaaviation.com.br/inventory`.
- `image_link`: `https://www.plaaviation.com.br/wa-catalogo/<id>.jpg`.
- `brand`: `P.L.A Aviation`.

## Como fazer
- **Aeronave nova:** salvar a foto principal (externa, aeronave inteira, sem matrícula, JPG ~1080 px) em `public/wa-catalogo/<id>.jpg` e acrescentar uma linha no `feed.csv`.
- **Mudou preço/horas/descrição:** editar a linha no `feed.csv`.
- **Trocou a foto:** substituir o arquivo `public/wa-catalogo/<id>.jpg` (mesmo nome).
- **Vendeu:** remover a linha do `feed.csv` (ou marcar `out of stock`).
- Commit e push no `main`: a Vercel publica em ~1 min e a Meta puxa na próxima hora.
- Use aspas duplas no campo que tiver vírgula (padrão CSV).

Observação: o catálogo antigo "P.L.A Aviation — Aeronaves" (ID 1640901953907571, alimentado pelo pla.app)
**não está mais ligado ao WhatsApp**. Pode continuar sendo usado para anúncios, mas o que aparece no
WhatsApp vem só deste feed.
