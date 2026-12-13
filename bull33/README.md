# Bull33 Cloud (espelho)

Espelho **sem modificações** do loader público [opiumbest/bull33](https://github.com/opiumbest/bull33)
(index.html, index.svg, sw.js, icon.svg), hospedado aqui para rodar via GitHub Pages (HTTPS).

- O loader registra o Service Worker `sw.js` e descobre dinamicamente os "homes"
  (backends remotos que servem o hub de jogos) via WISP + manifest assinado.
- Os jogos são **cloud**: o conteúdo pesado fica nos backends remotos, não neste repo.
- Se todos os homes caírem, o loader mostra erro de conexão — isso é limitação do backend, não do espelho.
- Atualizar: baixar os arquivos novos do repositório oficial e substituir estes, sem editar o JS ofuscado.
