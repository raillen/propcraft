# Diagramas técnicos

Diagramas próprios para contratos propostos. As setas indicam ordem de processamento, hierarquia ou sentido de fluxo conforme a legenda.

## Camadas e comandos

Do cliente ao dispatcher. O composition root injeta catálogos, sessão, codecs e renderer. As dependências permitidas estão na [arquitetura](../ARCHITECTURE.md).

```mermaid
flowchart LR
  UI[Interface] --> CMD[Registro e dispatcher]
  HTTP[Bridge HTTP e SSE] --> CMD
  MCP[MCP stdio] --> CMD
  CMD --> HANDLERS[Handlers e sessão]
  HANDLERS --> GEN[Geradores e core]
  HANDLERS --> EXP[Exportador]
  GEN --> SNAP[Snapshot de asset]
  SNAP --> RENDER[Adaptador de viewport]
  SNAP --> EXP
```

## Geração e randomização

Setas seguem candidato, até validação e commit. O caminho de falha preserva a revisão anterior. [Randomização](../systems/RANDOMIZATION.md) · [API](../systems/AGENT_API.md)

```mermaid
flowchart TD
  PRE[Defaults, preset e overrides] --> LOCK[Travas e dependências]
  LOCK --> SEED[Sub-seeds por grupo]
  SEED --> TRY[Propor candidato]
  TRY --> CHECK{Restrições válidas}
  CHECK -->|Sim| GEN[Gerar e inspecionar]
  CHECK -->|Tentar novamente| SEED
  CHECK -->|Limite excedido| FAIL[Diagnóstico]
  GEN --> REV{Revisão e inspeção aprovadas}
  REV -->|Sim| COMMIT[Publicar snapshot]
  REV -->|Não| FAIL
```

## Montagem e poses

![Vista explodida com eixo Y, socket, plug e contatos da mesa](table-assembly.svg)

Vista explodida conceitual, sem escala nem transformação de exportação. O topo é a origem da hierarquia. As pernas entram no módulo base. O SVG mostra a separação ao longo de Y. [Sistema modular](../systems/MODULAR_SYSTEM.md)

```mermaid
graph TD
  TOP["Tampo · tabletop"] --> PS["Socket inferior · normal -Y"]
  PS -. "separação para inspeção" .-> CS["Plug da base · normal +Y"]
  CS --> BASE["Módulo de base"]
  BASE --> FL["Pé dianteiro esquerdo"]
  BASE --> FR["Pé dianteiro direito"]
  BASE --> BL["Pé traseiro esquerdo"]
  BASE --> BR["Pé traseiro direito"]
```

O encaixe usa frame da parte pai, frame do socket, correção de mating e inversa do plug. Pose usa frame base do filho e pivô local. A reserva inclui estados intermediários, não só início e fim. [Motor Motion](../engines/motion.md)

```mermaid
flowchart LR
  P["World do pai"] --> S["Socket pai"]
  S --> M["Meia-volta de mating se oposto"]
  M --> I["Inversa do socket filho"]
  I --> W["World do filho"]
  W --> H["Pivô local, eixo e curso"]
  H --> E["Envelope de movimento"]
  E --> V{Obstáculo no trajeto}
  V -->|Sim| D[Diagnóstico]
  V -->|Não| O[Pose candidata]
```

## Construção por seções

Anel radial tem eixo global do motor. Sweep transporta o frame pela curva. Loft interpola seções correspondentes. [Revolution](../engines/revolution.md) · [Sweep](../engines/sweep.md) · [Loft](../engines/loft.md)

```mermaid
flowchart LR
  A["r e y no perfil"] --> B["Anel em torno de Y"] --> C["Costura e polos"]
  D["Curva e tangente"] --> E["Frame transportado"] --> F["Seção por estação"]
  G["Perfis em estações"] --> H["Alinhar índices de contorno"] --> I["Interpolar entre seções"]
  C --> M["Buffers orientados"]
  F --> M
  I --> M
```

## Materiais, recursos e exportação

O snapshot retém descritores. Renderer e exportador retêm recursos próprios e liberam quando terminam. [Texturas](../visual/TEXTURES.md) · [Exportação](../quality/EXPORT.md)

```mermaid
flowchart LR
  SLOT[Slot e acabamento lógico] --> TEX[Gerar mapas por seed e canal]
  TEX --> SNAP[Snapshot e descritores]
  SNAP --> R[Viewport ou miniatura]
  SNAP --> E[Exportação por formato]
  R --> C[Cache referenciado]
  E --> A[Artefato e diagnósticos]
  C --> D[Descarte quando último dono libera]
  E --> D
```

## Troca entre estúdios

Cada nó produz artefato e envelope. A ferramenta escolhe suportes, converte espaço e verifica o encaixe. [Contrato de troca](../systems/INTEROPERABILITY.md)

```mermaid
flowchart TD
  P[PropCraft] --> G[GLB e descritor versionado]
  B[PolyCraft] --> G
  F[FloraGen] --> G
  G --> AD[Adaptador de origem e eixos]
  AD --> FIT[Apoio, socket e espaço reservado]
  FIT --> OUT[Composição validada]
```
