# Solaris

Jogo arcade 2D de ação orbital: pilote a sonda **Solaris**, desvie das investidas inimigas, colete centelhas para ativar a **Sobrecarga** e derrube chefes em ondas cada vez mais intensas. Feito para rodar bem em celulares modestos, com toque na horizontal, e também no computador com teclado e mouse.

> Baixe o APK mais recente na aba [Releases](../../releases/tag/apk-latest) (`Solaris.apk`).

## Recursos

- **Ondas infinitas** com mini chefe nas ondas 5, 15, 25... e chefe principal nas ondas 10, 20, 30..., em 3 fases.
- **Chefes:** Sentinela (onda 5), Ceifador (15), Prisma-Mãe (25), Dreadnought (10), Hidra (20) e Eclipse (30). Depois o ciclo recomeça mais forte.
- **Inimigos:** Batedor, Atacante, Bastião, Divisor, Espectro, Lanceiro, Égide e Prisma.
- **Cartas de melhoria** a cada onda, com raridade comum, rara e lendária, rerrolagens e cartas exclusivas de chefe.
- **Raspão (graze) e combo** de até 8: passar rente aos tiros inimigos carrega a Sobrecarga e aumenta a pontuação.
- **Hangar** com 4 naves jogáveis e 5 skins:

  | Nave | Estilo |
  |---|---|
  | Solaris | Equilibrada, atributos padrão |
  | Vespa | Rápida e frágil (casco 3), raspões enchem mais Sobrecarga |
  | Bastilha | Lenta e blindada (casco 5), absorve 1 contato por onda |
  | Prisma | Leque de 3 tiros, abates com tiro lateral dão mais pontos |

- **Cenários por bioma:** a nebulosa muda de cor a cada 10 ondas.
- **Estatísticas, conquistas e save automático** no próprio aparelho.
- **Trilha sonora** própria para menu, batalha e chefes, e som de tiro diferente por nave.
- **Opções de HUD** (escala, opacidade, margem e modos completo, compacto e mínimo) e qualidade gráfica Alta, Média, Baixa ou automática.
- **Modo benchmark** para medir o desempenho no seu aparelho.
- **Português e inglês.**

## Controles

| Ação | Celular | Computador |
|---|---|---|
| Mover | Arrastar na metade esquerda da tela | W A S D ou setas |
| Mirar | Arrastar na metade direita (atira sozinho) | Mouse |
| Atirar | Automático ao mirar | Espaço ou botão esquerdo do mouse |
| Impulso (esquiva com invulnerabilidade) | Botão Impulso | Shift esquerdo ou botão direito do mouse |
| Pausar | Botão de pausa | P ou Esc |
| Som | Configurações | M |

As teclas podem ser mudadas em Configurações.

## Rodando o projeto

Requisitos: Node.js 20 ou mais novo.

```bash
npm install --legacy-peer-deps
npm run dev      # servidor local em http://localhost:3000
npm run lint     # checagem de tipos (tsc --noEmit)
npm run build    # gera a pasta dist/
npm run preview  # testa o build gerado
```

## Tecnologias

React 19, Vite, TypeScript e Tailwind CSS 4. O jogo roda em um motor próprio sobre Canvas 2D (`SolarisEngine`), com pools de objetos para evitar coletas de lixo durante a partida e áudio gerado pelo Web Audio.

```
src/
  game/        motor, áudio, hangar, save, estatísticas, cutscene e benchmark
  components/  telas e janelas (menu, hangar, pausa, game over, configurações)
  data/        textos de lore
  assets/      imagens (WebP)
public/        áudio, sprites da cutscene, manifest e service worker
```

## APK Android

O workflow [`build-apk.yml`](.github/workflows/build-apk.yml) roda a cada push na `main`: verifica os tipos, gera o build web, empacota com Capacitor (tela horizontal e imersiva) e publica o arquivo `Solaris.apk` na Release `apk-latest`, com link fixo.

Para o Android aceitar a atualização por cima do app instalado, o APK precisa manter a mesma assinatura. Configure uma vez o secret `DEBUG_KEYSTORE_B64` em **Settings → Secrets and variables → Actions**.

## Jogar no navegador

O site também funciona como PWA: depois da primeira visita ele abre offline e pode ser instalado na tela inicial pelo Chrome.

## Desempenho

O alvo é rodar a 45 a 60 FPS em um celular de 2 GB de RAM. A opção de qualidade automática reduz a resolução quando o aparelho não acompanha. Use o modo benchmark nas configurações para medir.

## Licença

Ainda não definida: todos os direitos reservados pelo autor até que uma licença seja adicionada.
