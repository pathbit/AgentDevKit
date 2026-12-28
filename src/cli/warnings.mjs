import { packageInfo } from '../config.mjs';

export function worktreeWarning(language) {
  return {
    pt: 'Apontamentos, artefatos e dados privados podem ficar visíveis no Git. Confira o status antes de adicionar arquivos. Regras antigas podem afetar outras worktrees.',
    en: 'References, artifacts and private data may remain visible to Git. Check status before adding files. Older rules may affect other worktrees.',
    es: 'Referencias, artefactos y datos privados pueden quedar visibles en Git. Revise el estado antes de agregar archivos. Reglas anteriores pueden afectar otras worktrees.',
  }[language];
}

export function linuxXattrWarning(language) {
  return {
    pt: 'Atributos estendidos em arquivos Linux não foram totalmente verificados; a substituição pode perdê-los. Revise os metadados e mantenha uma cópia que os preserve.',
    en: 'Linux file extended attributes were not fully verified; replacement may lose them. Review metadata and keep a copy that preserves it.',
    es: 'No se verificaron completamente los atributos extendidos en Linux; la sustitución puede perderlos. Revise los metadatos y conserve una copia que los preserve.',
  }[language];
}

export function claudeInspectionWarning(language) {
  return {
    pt: 'Não foi possível verificar as regras Claude; sua ativação pode continuar desconhecida.',
    en: 'Could not inspect Claude rules; their activation may remain unknown.',
    es: 'No fue posible inspeccionar las reglas Claude; su activación puede seguir siendo desconocida.',
  }[language];
}

// One line about a project folder that was moved or copied. An idle journal follows the folder; a pending operation does not.
export function movedProjectWarning(language, recovery) {
  const path = JSON.stringify(recovery.movedFrom);
  return (recovery.status === 'ready' ? {
    pt: `A pasta do projeto mudou de caminho (antes: ${path}). O diário de recuperação não tinha operação pendente e passa a valer para o caminho atual.`,
    en: `The project folder changed path (before: ${path}). The recovery journal had no pending operation and now applies to the current path.`,
    es: `La carpeta del proyecto cambió de ruta (antes: ${path}). El diario de recuperación no tenía ninguna operación pendiente y pasa a valer para la ruta actual.`,
  } : {
    pt: `A pasta do projeto mudou de caminho com uma operação pendente (antes: ${path}). Devolva a pasta a esse caminho e execute recovery; se ela é uma cópia, conclua a operação no projeto original e copie de novo.`,
    en: `The project folder changed path with a pending operation (before: ${path}). Move the folder back to that path and run recovery; if it is a copy, finish the operation in the original project and copy it again.`,
    es: `La carpeta del proyecto cambió de ruta con una operación pendiente (antes: ${path}). Devuelva la carpeta a esa ruta y ejecute recovery; si es una copia, concluya la operación en el proyecto original y cópiela de nuevo.`,
  })[language];
}

export function retainedCopilotPromptsWarning(language) {
  return {
    pt: 'Prompts antigos preservados em .github/prompts podem manter o aviso de migração do VS Code. Confira os caminhos listados e revise os arquivos no projeto.',
    en: 'Legacy prompts preserved in .github/prompts can keep the VS Code migration notice visible. Review the listed files in the project.',
    es: 'Los prompts anteriores conservados en .github/prompts pueden mantener visible el aviso de migración de VS Code. Revise los archivos indicados en el proyecto.',
  }[language];
}

export function retainedClaudeWarning(language) {
  return {
    pt: 'Regras Claude preservadas podem continuar ativas globalmente; revise-as antes de considerar a desativação concluída.',
    en: 'Preserved Claude rules may still load globally; review them before considering deactivation complete.',
    es: 'Las reglas Claude conservadas pueden seguir activas globalmente; revíselas antes de dar por terminada la desactivación.',
  }[language];
}

export function claudeScopeWarning(language, omissions) {
  if (omissions.some(item => item.status === 'activation-unverified')) return {
    pt: 'A ativação de regras Claude não foi verificada; regras preservadas podem continuar ativas globalmente. Consulte as fontes e revise regras existentes e conflitos.',
    en: 'Claude rule activation is unverified; preserved rules may still load globally. Read their sources and review existing rules and conflicts.',
    es: 'No se ha verificado la activación de reglas Claude; las reglas conservadas pueden seguir activas globalmente. Consulte sus fuentes y revise reglas existentes y conflictos.',
  }[language];
  return {
    pt: 'Algumas regras não têm escopo equivalente comprovado no Claude. Consulte as fontes e revise regras existentes e conflitos antes de presumir sua ativação.',
    en: 'Some rules have no verified equivalent scope in Claude. Read their sources and review existing rules and conflicts before assuming activation.',
    es: 'Algunas reglas no tienen un alcance equivalente comprobado en Claude. Consulte sus fuentes y revise las reglas existentes y los conflictos antes de suponer su activación.',
  }[language];
}

// Client files under earlier names that stayed: edited, not the kit's, staged or linked by a project command.
export function keptMirrorsWarning(language, paths) {
  const list = `${paths.slice(0, 10).join(', ')}${paths.length > 10 ? ` (+${paths.length - 10}; --json)` : ''}`;
  return {
    pt: `Arquivos de agente com nomes anteriores foram mantidos porque diferem do que o kit gerou: ${list}. Leve suas alterações para os arquivos com os nomes atuais e remova os antigos.`,
    en: `Agent files under earlier names were kept because they differ from what the kit generated: ${list}. Move your changes to the files under the current names and remove the old ones.`,
    es: `Los archivos de agente con nombres anteriores se conservaron porque difieren de lo que generó el kit: ${list}. Lleve sus cambios a los archivos con los nombres actuales y elimine los antiguos.`,
  }[language];
}

// Kit scripts the project edited, moved or kept with their earlier code beside the current libraries.
export function keptScriptsWarning(language, paths) {
  const list = `${paths.slice(0, 10).join(', ')}${paths.length > 10 ? ` (+${paths.length - 10}; --json)` : ''}`;
  return {
    pt: `Scripts do kit que o projeto editou mantêm o código anterior e podem não funcionar com esta versão: ${list}. Para usar o atual, mova sua cópia para fora do projeto, execute update e reaplique a alteração.`,
    en: `Kit scripts the project edited keep their earlier code and may not work with this version: ${list}. To use the current one, move your copy out of the project, run update and apply your change again.`,
    es: `Los scripts del kit que el proyecto editó conservan el código anterior y pueden no funcionar con esta versión: ${list}. Para usar el actual, mueva su copia fuera del proyecto, ejecute update y vuelva a aplicar su cambio.`,
  }[language];
}

// An installation from before the English names: point at the table of old and new names.
export function renamedNamesWarning(language) {
  const base = `https://github.com/pathbit/AgentDevKit/blob/v${packageInfo.version}/`;
  return {
    pt: `Comandos, skills, agentes, regras e pastas do kit agora têm nomes em inglês; os antigos deixam de funcionar. Tabela: ${base}docs/pt-BR/CHANGELOG.md#nomes-antigos-e-novos`,
    en: `The kit's commands, skills, agents, rules and folders now have English names; the old ones stop working. Table: ${base}CHANGELOG.md#old-and-new-names`,
    es: `Los comandos, skills, agentes, reglas y carpetas del kit ahora tienen nombres en inglés; los antiguos dejan de funcionar. Tabla: ${base}docs/es/CHANGELOG.md#nombres-antiguos-y-nuevos`,
  }[language];
}
