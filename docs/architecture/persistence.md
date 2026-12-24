# Persistência

> **SSOT (Fonte Única de Verdade):** Este documento define a política de salvamento local via `localStorage` e recuperação de sessão.

## 1. Objetivo do Documento
Definir como o estado da partida é armazenado e restaurado localmente no navegador, protegendo contra recarregamentos acidentais sem adicionar backend.

## 2. Descrição do Sistema
Aplicação *single-player* no cliente utilizando exclusivamente **`localStorage`**, sem necessidade de servidor ou banco de dados remoto.

## 3. Política de Auto-Save (Decidido — Entre Nós e Fases)
- **Momento do Salvamento:** O adaptador de persistência grava o `RunState` em JSON sob chave versionada (ex.: `shadow_myths_run_v1`) sempre que ocorre transição segura fora de um turno de combate (`MAP`, `REWARD`, `SHOP`, `PREPARATION`, `EVENT`, `DIVINE_CHOICE`, `VICTORY`, `DEFEAT`), removendo `combat` antes de persistir.
- **Comportamento em `F5` Durante Combate:** Se a página for recarregada no meio de um combate, o jogador retoma a partida no ponto de entrada do nó atual (reiniciando aquele combate com o `rngState` e o estado de personagem salvos antes da luta).
- **Limpeza Pós-Partida:** Na derrota ou vitória, `EndRunScreen` preserva o resumo (`summary`) mesmo em caso de `F5`, e o registro salvo só é apagado ao sair de `EndRunScreen` (`EXIT_END_RUN`) para respeitar *permadeath*.

## 4. Tratamento de Erros e Migração
- O `RunState` inclui `version: number`. Se o JSON salvo estiver corrompido, ilegível ou pertencer a uma versão incompatível sem migrador, o adaptador descarta o save com fallback seguro para `START`.
- Chamadas a `localStorage` devem ficar encapsuladas em `src/ui/hooks/` com `try/catch` para suportar modos privados/restrições de cota sem travar o jogo.

## 5. Relacionamento com Outros Sistemas
- Serialização e campo `version` em `RunState`: [Modelos de Dados](data-models.md).
- Transições de fase e descarte de `CombatState`: [Gerenciamento de Estado](state-management.md).
- Inexistência de backend: [Stack Tecnológica](technology-stack.md).

## 6. Estado Atual
- **Estado de Implementação:** **Não implementado.**
