# Direção artística

O estilo controla receita visual, formas permitidas, bordas, acabamentos e tratamento de detalhes. Interfaces funcionais, assentos, apoios e sockets preservam suas relações. A mudança de estilo precisa passar pelas restrições de geometria do gerador. Aplique diferença visual antes de escolher iluminação de apresentação.

| ID | Estilo | Mesa de referência |
|---|---|---|
| `realistic-pbr` | [Realistic PBR](styles/realistic-pbr.md) | quinas usinadas e acabamento de madeira real |
| `realistic-low-poly` | [Realistic Low Poly](styles/realistic-low-poly.md) | tampo de leitura realista com microchanfro em mapa |
| `stylized-hq` | [Stylized HQ](styles/stylized-hq.md) | borda mais generosa e pernas escultóricas |
| `cartoon-cozy` | [Cartoon Cozy](styles/cartoon-cozy.md) | cantos suaves e base acolhedora |
| `hand-painted` | [Hand Painted](styles/hand-painted.md) | pintura de veios, cantos e áreas em cor local |
| `toon-fantasy` | [Toon Fantasy](styles/toon-fantasy.md) | seção arqueada e motivos originais |
| `retro-ps1` | [Retro PS1](styles/retro-ps1.md) | contorno econômico com atlas pequeno |

## Comparação controlada

Renderize a mesma receita funcional: tampo com envelope 1,40 × 0,80 m, superfície a 0,75 m, base four-legs, seed alpha e pose neutra. Cada estilo pode alterar o perfil visual dentro desse envelope e a leitura da seção, preservando quatro contatos e um suporte horizontal. Registre vistas principal, lateral, traseira e três quartos com mesma câmera, fundo e luz neutra. Faça também uma miniatura de catálogo. Na etapa atual são propostas conceituais. As páginas individuais definem como avaliá-las quando houver gerador.

Exportação preserva geometria e materiais que o formato suporta. Shaders de exibição, luz de cena e manipulação de câmera são decisões de apresentação. Se um efeito definir o objeto, use uma representação exportável ou emita diagnóstico de perda. Veja [LOD](../quality/LOD.md) e [materiais](MATERIALS.md).
