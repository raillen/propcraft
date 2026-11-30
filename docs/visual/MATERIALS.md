# Materiais lógicos

Um material lógico descreve o acabamento reutilizável e os mapas em escala física. Uma instância associa valores efetivos e sub-seed a um slot. O adapter de renderização instancia GPU. O exportador traduz para capacidades do formato e emite perda quando necessário. Shader de inspeção e seleção não contaminam os materiais.

```ts
interface MaterialDefinition {
  readonly id: string
  readonly baseColorSrgb: string
  readonly roughness: number
  readonly metalness: number
  readonly emissionLinear: Vec3
  readonly opacity: number
  readonly alphaMode: 'opaque' | 'mask' | 'blend'
  readonly textureIds: Readonly<Partial<Record<TextureChannel, string>>>
}
```

As faixas abaixo são pontos de partida artísticos. M é metalness de superfície condutora sem cobertura. R é roughness. Use mapas normais e AO em linear, emissão e alpha conforme [texturas](TEXTURES.md). Vidro recebe transparência explícita. AO só reforça regiões ocluídas. Use normal ou roughness para microdanos. Emissão padrão é zero, opacidade 1 salvo indicação. Para GLB alinhe canais aos requisitos PBR. Para OBJ declare perda de normal avançada, AO e PBR quando o consumidor exigir.

| Acabamento | Paleta e R/M | Textura, escala e envelhecimento | Uso |
|---|---|---|---|
| Madeira e envelhecida | mel → cinza, R .35–.85 M 0 | veios longitudinais, largura mm–cm, bordas perdem verniz | mesa, banco, barril |
| Madeira pintada, compensado, MDF, laminado | cores sólidas ou folha, R .25–.75 M 0 | pintura em lascas de mm, camadas no corte do compensado, borda MDF distinta, repetição métrica no laminado | armário e tampo, realista/Cozy |
| Aço, alumínio e ferro | cinzas frios ou neutros, R .15–.65 M 1 exposto | riscos orientados por usinagem, ferrugem localizada em liga ferrosa | estrutura e oficina |
| Cobre e latão | laranja e dourado apagado, R .20–.65 M 1 exposto | pátina em sulco e regiões úmidas, pátina dielétrica | luminária e ferragens |
| Metal pintado e oxidado | cor de cobertura, R .3–.9 e M 0 na cobertura | descascado nas quinas revela metal, poeira em partes protegidas | poste, gabinete e props urbanos |
| Plástico e borracha | neutros ou pigmentados, R .2–.8 e .55–.95 M 0 | riscos finos e marca de molde, borracha com trama ou desgaste em contato | teclado, caixa, pé e rodas |
| Vidro e fosco | incolor ou leve matiz, R .05–.5 M 0 e alpha conforme formato | manchas suaves, espessura de malha quando visível, difusão no fosco | garrafa e luminária, fallback opaco declarado |
| Cerâmica e porcelana | pigmentos quentes e branco, R .18–.6 M 0 | microvariação de esmalte, lascas pontuais no pé, sem ruído de metal | louça e vasos |
| Tecido, couro e vime | pigmentos de fibra, R .35–.95 M 0 | trama por escala cm, costura por eixo, grão e dobra em couro, padrão entrelaçado no vime | cadeira e cestos, simplificação em mapa distante |
| Papel e papelão | creme ou castanho, R .6–.95 M 0 | fibras finas, vincos e manchas, ondulação visível só nas bordas úteis | livros, rótulo e caixa |
| Pedra, concreto e cimento | creme, cinza, areia, R .6–1 M 0 | grão em cm no agregado e mm na superfície, manchas de contacto e risco | base de poste e elemento urbano |
| Emissivo e fantástico | acentos concentrados, R .2–.8, M conforme substrato | máscaras localizadas, pulsação só em apresentação se opt-in | visor, difusor e adorno, perda de dinâmica em OBJ |

Para um estilo pictórico ou retrô reduza variação microtextural e adapte resolução. Para PBR preserve sinais de cada família de material. Sem duplicar material lógico por prop. Teste finitude, clamps, canais e coerência de textura em slots orientados em eixos distintos.
