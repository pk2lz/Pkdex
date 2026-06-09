# Pkdex

Uma Pokédex interativa desenvolvida com HTML, CSS e JavaScript Vanilla, consumindo dados diretamente da [PokéAPI](https://pokeapi.co/).

## ✨ Funcionalidades (Features)

- **Integração com PokéAPI**: Consumo em tempo real de dados, sprites, status e descrições dos Pokémon.
- **Carregamento Otimizado (Infinite Scroll em lotes)**: Carrega 40 Pokémon por vez para garantir uma experiência rápida e fluida, sem travar o navegador.
- **Busca Avançada**: Permite buscar Pokémon por nome ou por ID (número da Pokédex). A busca também funciona globalmente para Pokémon que ainda não foram renderizados na tela.
- **Filtro por Gerações**: Botões de filtro rápido para exibir Pokémon de gerações específicas (da Gen I até a Gen V).
- **Design Dinâmico**: As cores, fundos e sombras (glow) dos cartões e badges adaptam-se automaticamente ao tipo principal de cada Pokémon.
- **Modal de Detalhes Completo**: Ao clicar em um Pokémon, um modal detalhado é aberto contendo:
  - Sprite em alta qualidade
  - Descrição oficial da Pokédex (Flavor text)
  - Medidas como Altura e Peso
  - Experiência Base e Soma Total de Stats
  - Barras animadas das estatísticas base (HP, Ataque, Defesa, etc.)
  - Habilidades, indicando visualmente as habilidades ocultas (hidden abilities)
- **Navegação Simplificada no Modal**: Botões para navegar rapidamente para o próximo Pokémon ou para o anterior diretamente pelo modal.
- **Acessibilidade e Atalhos**: 
  - Feche o modal usando a tecla `Esc` ou clicando fora dele.
  - Navegue entre os Pokémon usando as setas do teclado (`←` e `→`).
  - Clique na Pokébola (logo) no cabeçalho para voltar suavemente ao topo da página.