import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { packageRoot, releaseCommand, releaseCommandFor } from './config.mjs';
import { text as cliText } from './i18n.mjs';
import { hasLegacyDocumentationSkill } from './legacy-documentation.mjs';
import { inspectIntegrations, inspectProject } from '../.pbai4devs/scripts/inspect-project/SCRIPT.mjs';
import { lastEarlierRelease } from '../.pbai4devs/scripts/lib/legacy-names.mjs';

const messages = {
  pt: {
    install: 'Instale o AgentDevKit neste projeto.', verify: 'Confira a instalação.',
    configure: 'Conclua a preparação inicial.', prepare: 'Prepare o ambiente existente.',
    prd: 'Defina ou conclua o PRD.', ux: 'Defina UX/UI ou justifique sua não aplicação.',
    design: 'Conclua o design técnico.',
    spec: 'Defina a próxima spec.', implement: 'Planeje a implementação da spec.', roadmap: 'Revise o roadmap e escolha o próximo incremento.',
    inspect: 'Confira o estado do projeto antes de avançar.',
    incomplete: 'O inventário do projeto está incompleto.',
    incompleteInstruction: 'Inspecione manualmente a estrutura e os documentos antes de escolher uma etapa; não presuma que o projeto está vazio.',
    depthNote: 'A inspeção não entrou em pastas além do limite de profundidade; confira o conteúdo antes de decidir:',
    productPreparation: 'Inventarie e mapeie documentos e decisões existentes antes de registrar a preparação; não presuma que estejam ausentes.',
    productReview: 'Confira o estado, os caminhos e as evidências dos documentos existentes antes de escolher uma etapa; não presuma ausência ou aprovação.',
    productEvidence: 'Confira os documentos e as evidências de aprovação; status registrado, por si só, não comprova aprovação.',
    ask: 'Use a skill indicada no agente; confirme as decisões ainda pendentes.',
    existing: 'Preserve código e decisões existentes; não reinicie a definição do produto.',
    runReferences: 'Confira estes arquivos antes de escolher o comando de execução.',
    runUnknown: 'Identifique o módulo ou peça o comando usado pela equipe. Consulte o README do projeto quando houver.',
    partial: 'A operação pode ter deixado alterações ou arquivos temporários.',
    partialInstruction: 'Interrompa outras operações; preserve arquivos e backups e revise o estado antes de tentar novamente. Backups podem estar incompletos: compare-os antes de restaurar.',
    check: 'Confira se os recursos dos agentes estão sincronizados.',
    next: 'Consulte a próxima etapa do projeto.',
    preview: 'Veja o plano de sincronização antes de aplicar.',
    apply: 'Aplique somente após revisar o plano.',
    review: 'Revise os itens apontados e repita a verificação.',
    integrations: 'Veja os artefatos de outros métodos que podem ajudar nesta tarefa.',
    document: 'Levante evidências para documentar o sistema existente.',
    documentReview: 'Valide os comportamentos com as evidências e complemente os documentos acordados.',
    documentUpdate: 'Atualize o kit para disponibilizar a skill de documentação.',
    stateCopy: 'Copie o arquivo de estado de um computador onde este projeto foi instalado.',
    stateCopyHow: state => `Coloque-o em ${state}, depois confira a atualização e aplique-a.`,
    stateRecreate: 'Sem cópia? Recrie o arquivo de estado com a versão anterior.',
    stateRecreateHow: (state, release) => `Execute este comando em uma pasta vazia, com os mesmos --agents e --lang da primeira instalação (a ${release} foi a última versão com os nomes antigos). Copie ${state} dessa pasta para este projeto e execute update.`,
  },
  en: {
    install: 'Install AgentDevKit in this project.', verify: 'Check the installation.',
    configure: 'Complete the initial preparation.', prepare: 'Prepare the existing environment.',
    prd: 'Define or complete the PRD.', ux: 'Define UX/UI or document why it does not apply.',
    design: 'Complete the technical design.',
    spec: 'Define the next spec.', implement: 'Plan the spec implementation.', roadmap: 'Review the roadmap and select the next increment.',
    inspect: 'Inspect the project before proceeding.',
    incomplete: 'The project inventory is incomplete.',
    incompleteInstruction: 'Inspect the structure and documents manually before choosing a step; do not assume the project is empty.',
    depthNote: 'The inspection did not enter folders beyond the depth limit; check their content before deciding:',
    productPreparation: 'Inventory and map existing documents and decisions before recording preparation; do not assume they are absent.',
    productReview: 'Check the state, paths and evidence of existing documents before choosing a step; do not assume absence or approval.',
    productEvidence: 'Check the documents and evidence of approval; a recorded status alone does not establish approval.',
    ask: 'Use the indicated skill in your agent; confirm outstanding decisions.',
    existing: 'Preserve existing code and decisions; do not restart product discovery.',
    runReferences: 'Review these files before choosing a startup command.',
    runUnknown: 'Identify the module or ask for the command the team uses. Check the project README when available.',
    partial: 'The operation may have left changes or temporary files.',
    partialInstruction: 'Stop other operations; preserve files and backups and review the state before retrying. Backups may be incomplete: compare them before restoring.',
    check: 'Check whether your agent resources are in sync.',
    next: 'Find the next step for this project.',
    preview: 'Review the synchronization plan before applying it.',
    apply: 'Apply only after reviewing the plan.',
    review: 'Review the reported items and run the check again.',
    integrations: 'Find artifacts from other methods that can help with this task.',
    document: 'Gather evidence to document the existing system.',
    documentReview: 'Verify behavior against the evidence and supplement the agreed documents.',
    documentUpdate: 'Update the kit to add the documentation skill.',
    stateCopy: 'Copy the state file from a computer where this project was installed.',
    stateCopyHow: state => `Put it at ${state}, then review the update and apply it.`,
    stateRecreate: 'No copy left? Recreate the state file with the earlier release.',
    stateRecreateHow: (state, release) => `Run this command on an empty folder, with the same --agents and --lang as the first installation (${release} was the last release with the old names). Copy ${state} from that folder into this project, then run update.`,
  },
  es: {
    install: 'Instale AgentDevKit en este proyecto.', verify: 'Compruebe la instalación.',
    configure: 'Complete la preparación inicial.', prepare: 'Prepare el entorno existente.',
    prd: 'Defina o complete el PRD.', ux: 'Defina UX/UI o justifique que no se aplica.',
    design: 'Complete el diseño técnico.',
    spec: 'Defina la próxima spec.', implement: 'Planifique la implementación de la spec.', roadmap: 'Revise el roadmap y elija el próximo incremento.',
    inspect: 'Inspeccione el proyecto antes de continuar.',
    incomplete: 'El inventario del proyecto está incompleto.',
    incompleteInstruction: 'Inspeccione manualmente la estructura y los documentos antes de elegir una etapa; no suponga que el proyecto está vacío.',
    depthNote: 'La inspección no entró en carpetas más allá del límite de profundidad; revise su contenido antes de decidir:',
    productPreparation: 'Inventaríe y relacione los documentos y decisiones existentes antes de registrar la preparación; no suponga que faltan.',
    productReview: 'Revise el estado, las rutas y las evidencias de los documentos existentes antes de elegir una etapa; no suponga ausencia ni aprobación.',
    productEvidence: 'Revise los documentos y las evidencias de aprobación; un estado registrado no demuestra por sí solo la aprobación.',
    ask: 'Use la skill indicada en su agente y confirme las decisiones pendientes.',
    existing: 'Preserve el código y las decisiones existentes; no reinicie el producto.',
    runReferences: 'Revise estos archivos antes de elegir el comando de ejecución.',
    runUnknown: 'Identifique el módulo o pida el comando que usa el equipo. Consulte el README del proyecto si está disponible.',
    partial: 'La operación puede haber dejado cambios o archivos temporales.',
    partialInstruction: 'Detenga otras operaciones; conserve archivos y respaldos y revise el estado antes de reintentar. Los respaldos pueden estar incompletos: compárelos antes de restaurar.',
    check: 'Compruebe si los recursos de sus agentes están sincronizados.',
    next: 'Consulte el siguiente paso del proyecto.',
    preview: 'Revise el plan de sincronización antes de aplicarlo.',
    apply: 'Aplique el plan después de revisarlo.',
    review: 'Revise los elementos indicados y repita la comprobación.',
    integrations: 'Busque artefactos de otros métodos que puedan ayudar con esta tarea.',
    document: 'Reúna evidencias para documentar el sistema existente.',
    documentReview: 'Verifique los comportamientos con las evidencias y complete los documentos acordados.',
    documentUpdate: 'Actualice el kit para disponer de la skill de documentación.',
    stateCopy: 'Copie el archivo de estado desde un equipo donde se instaló este proyecto.',
    stateCopyHow: state => `Colóquelo en ${state}; después revise la actualización y aplíquela.`,
    stateRecreate: '¿No queda ninguna copia? Vuelva a crear el archivo de estado con la versión anterior.',
    stateRecreateHow: (state, release) => `Ejecute este comando en una carpeta vacía, con los mismos --agents y --lang de la primera instalación (la ${release} fue la última versión con los nombres antiguos). Copie ${state} de esa carpeta a este proyecto y ejecute update.`,
  },
};

const productStages = {
  configure: 'preparation', prd: 'prd', ux: 'ux', design: 'design',
  roadmap: 'roadmap', spec: 'spec', implement: 'implementation', inspect: 'inspection',
};

function quote(value, platform) {
  return platform === 'win32' ? `'${String(value).replaceAll("'", "''")}'`
    : `'${String(value).replaceAll("'", "'\\''")}'`;
}

function commandLine(args, platform) {
  return (platform === 'win32' ? '& ' : '') + args.map(value => quote(value, platform)).join(' ');
}

export function nextCommand(action, target, language, platform = process.platform, useCurrentPackage = false) {
  const executable = useCurrentPackage
    ? commandLine([process.execPath, join(packageRoot, 'bin/agentdevkit.mjs')], platform)
    : `${platform === 'win32' ? '& ' : ''}${releaseCommand}`;
  return `${executable} ${action} --target ${quote(target, platform)} --lang ${quote(language, platform)}`;
}

function workflow(report, intent) {
  const state = report.maturity;
  const app = state.signals.application;
  if (report.scan.truncated || (intent === 'product' && !report.documentation.scan.complete)) return ['incomplete', null];
  if (intent === 'run') {
    if (app || report.compose.length || report.dockerfiles.length || report.commands.length) return ['prepare', 'prepare-dev'];
    return ['inspect', null];
  }
  if (intent === 'product') {
    if (!state.configuration.present || state.configuration.preparation === 'pending') return ['configure', 'configure-project'];
    if (state.configuration.preparation !== 'done') return ['inspect', null];
    for (const [name, accepted, key, skill] of [
      ['prd', ['approved'], 'prd', 'create-prd'],
      ['ux_ui', ['approved', 'not-applicable'], 'ux', 'create-ux-ui'],
      ['design', ['approved'], 'design', 'create-design-doc'],
    ]) {
      const document = state.planning[name];
      if (!document.path || !document.present || !document.status) return ['inspect', null];
      if (!accepted.includes(document.status)) return [key, skill];
    }
  }
  if (intent !== 'product' && app && (!state.configuration.present || !state.planning.ready)) return ['prepare', 'prepare-dev'];
  if (state.configuration.preparation !== 'done') return app ? ['prepare', 'prepare-dev'] : ['configure', 'configure-project'];
  if (state.planning.prd.status !== 'approved') return ['prd', 'create-prd'];
  if (!['approved', 'not-applicable'].includes(state.planning.ux_ui.status)) return ['ux', 'create-ux-ui'];
  if (state.planning.design.status !== 'approved') return ['design', 'create-design-doc'];
  if (state.level === 'maintenance' || !state.releasesComplete) return ['roadmap', 'manage-roadmap'];
  if (intent !== 'product' && app && state.configuration.technicalSetup === 'done' && !report.contract.complete) return ['prepare', 'prepare-dev'];
  const { roadmap, specs } = state.planning;
  if (!roadmap?.present || !['planned', 'approved'].includes(roadmap.status) || !specs?.path || !specs.complete || specs.items.length > 1) return ['roadmap', 'manage-roadmap'];
  if (!specs.items.length) return ['spec', 'create-spec'];
  const [spec] = specs.items;
  if (!spec.linked || !['open', 'in-progress'].includes(spec.roadmapState) || !spec.status) return ['roadmap', 'manage-roadmap'];
  if (spec.status !== 'approved') return ['spec', 'create-spec'];
  return ['implement', 'implement-spec'];
}

function runReferences(report) {
  const testPath = /(?:^|[./_-])(?:tests?|fixtures?|e2e)(?:$|[./_-])/i;
  const ordered = paths => [...new Set(paths.filter(path => path.length <= 512 && !/[\p{Cc}\p{Cf}]/u.test(path)))]
    .sort((left, right) => Number(testPath.test(left)) - Number(testPath.test(right))
      || left.split('/').length - right.split('/').length || (left < right ? -1 : Number(left > right)));
  const readmes = ordered(report.documentation.files
    .filter(file => file.kind === 'file' && file.sha256 && file.role === 'readme')
    .map(file => file.path));
  const launchFiles = ordered([...report.compose, ...report.dockerfiles, ...report.commands.map(({ file }) => file), ...report.manifests]);
  return [...readmes.slice(0, 2), ...(launchFiles.length ? launchFiles : ordered(report.sources)).slice(0, 4)];
}

export function getNextSteps({ command, target, language = 'en', projectLanguage = language, installed, possiblePartial = false, platform = process.platform, intent }) {
  target = resolve(target || '.');
  const text = messages[language] || messages.en;
  if (command === 'error' && possiblePartial) return [{ label: text.partial, instruction: text.partialInstruction, stage: 'review' }];
  const cli = action => nextCommand(action, target, language, platform);
  if (command === 'document-error') return [{ label: text.review, command: cli('document'), stage: 'review' }];
  if (command === 'document' || intent === 'document') {
    const skillAvailable = installed && hasLegacyDocumentationSkill(target);
    const skill = skillAvailable ? { skill: 'document-legacy' } : {};
    if (command !== 'document') return [{ label: text.document, command: cli('document'), ...skill, stage: 'documentation' }];
    if (skillAvailable) return [{ label: text.documentReview, ...skill, stage: 'documentation' }];
    return [installed
      // update saves --lang, so this suggestion keeps the language of the project.
      ? { label: text.documentUpdate, command: nextCommand('update', target, projectLanguage, platform), stage: 'installation' }
      : { label: text.install, command: cli('init --purpose document'), stage: 'installation' }];
  }
  if (!installed) return [{ label: text.install, command: cli('init'), stage: 'installation' }];
  const verification = { label: text.verify, command: cli('doctor'), stage: 'verification' };
  let report;
  try { report = inspectProject(target); }
  catch {
    if (intent === 'product') return [{ label: text.incomplete, instruction: text.incompleteInstruction }];
    return [verification];
  }
  const [key, skill] = workflow(report, intent);
  if (key === 'incomplete') {
    const step = { label: text.incomplete, instruction: text.incompleteInstruction };
    return ['init', 'update', 'sync', 'lang', 'agents', 'tools'].includes(command) ? [verification, step] : [step];
  }
  const inspector = join(target, '.pbai4devs/scripts/inspect-project/SCRIPT.mjs');
  const requiresEvidence = ['prd', 'ux', 'design', 'roadmap', 'spec', 'implement'].includes(key);
  const references = intent === 'run' && ['prepare', 'inspect'].includes(key) ? runReferences(report) : [];
  const step = {
    label: text[key],
    command: existsSync(inspector) ? commandLine([process.execPath, inspector], platform) : cli('doctor'),
    skill, stage: intent === 'product' ? productStages[key] : report.maturity.level,
    ...(intent === 'product' ? { maturity: report.maturity.level } : {}),
    ...(references.length ? { references } : {}),
    instruction: intent === 'product' && key === 'configure' ? text.productPreparation
      : intent === 'product' && key === 'inspect' ? text.productReview
      : intent === 'run' && key === 'inspect' ? text.runUnknown
      : references.length ? `${text.runReferences} ${text.ask} ${text.existing}`
      : `${text.ask}${key === 'prepare' ? ` ${text.existing}` : ''}${requiresEvidence ? ` ${text.productEvidence}` : ''}`,
  };
  // Folders the inspector did not enter are named in the step; they no longer invalidate the inventory.
  const unread = report.warnings.find(item => item.reason === 'depth-limit');
  if (unread) step.instruction += ` ${text.depthNote} ${JSON.stringify(unread.file)}${report.scan.depthLimited > 1 ? ` (+${report.scan.depthLimited - 1})` : ''}.`;
  return ['init', 'update', 'sync', 'lang', 'agents', 'tools'].includes(command) ? [verification, step] : [step];
}

export function operationalNext(result, options, { installed, planCanApply, projectLanguage }) {
  const { command, language, target, ok } = result;
  const strings = messages[language];
  const step = (key, action, stage = 'verification', commandLanguage = language) => [{
    label: strings[key], command: nextCommand(action, target, commandLanguage, process.platform, options.local === true), stage,
  }];
  if (result.clients?.length === 0 && command === 'agents') {
    return [{ label: strings.preview, instruction: result.message, stage: 'review' }];
  }
  if (result.error?.code === 'E_CLIENTS_RETIRED' || result.clients?.length === 0 && command === 'doctor') {
    return [{ label: cliText(language, 'clientsAvailable'), command: nextCommand('agents', target, language), stage: 'review' }];
  }
  const selection = options.clients ? ` --agents ${options.clients.join(',')}` : '';
  if (command === 'doctor' && installed) {
    // Without Git the check has nothing more to inspect, so the next step is the workflow.
    if (ok) return result.localIgnore?.status === 'no-git' ? step('next', 'next', 'workflow') : step('check', 'sync --check', 'verification', projectLanguage);
    return step('preview', 'sync --dry-run --json', 'review', projectLanguage);
  }
  if (options.check) {
    if (ok) return step('next', 'next', 'workflow');
    if (planCanApply && result.plan.length && !options.force) return step('preview', `sync --dry-run --json${selection}`, 'review');
  }
  if (options.dryRun && !options.check && ok && !options.force) {
    if (installed && !result.plan.length) return step('next', 'next', 'workflow');
    const purpose = options.purpose ? ` --purpose ${options.purpose}` : '';
    const local = options.local ? ' --local' : '';
    const yes = command === 'init' ? ' --yes' : '';
    const action = command === 'agents' && options.positionals?.length === 2
      ? `agents ${options.positionals[0]} ${options.clients.join(',')}` : `${command}${selection}`;
    return step('apply', `${action}${purpose}${local}${yes}`, 'apply');
  }
  if (options.check || options.dryRun) {
    return [{ label: strings.review, stage: 'review' }];
  }
  if (command === 'init' && options.purpose) {
    const verification = step('verify', 'doctor');
    if (options.purpose === 'agents') return verification;
    const key = options.purpose === 'document' ? 'document' : 'next';
    return [...step(key, `next --intent ${options.purpose}`, 'workflow'), ...verification];
  }
  return null;
}

const methods = {
  bmad: {
    name: 'BMad Method', url: 'https://github.com/bmad-code-org/BMAD-METHOD',
    product: {
      pt: 'Consulte o PRD e a arquitetura já discutidos.',
      en: 'Consult the existing PRD and architecture.',
      es: 'Consulte el PRD y la arquitectura existentes.',
    },
    run: {
      pt: 'Consulte a história e os critérios do incremento.',
      en: 'Consult the story and criteria for the increment.',
      es: 'Consulte la historia y los criterios del incremento.',
    },
  },
  openspec: {
    name: 'OpenSpec', url: 'https://github.com/Fission-AI/OpenSpec',
    plugin: 'openspec',
    product: {
      pt: 'Use as specs vigentes para entender o comportamento atual.',
      en: 'Use the current specs to understand existing behavior.',
      es: 'Use las specs vigentes para entender el comportamiento actual.',
    },
    run: {
      pt: 'Revise a proposta e os deltas da mudança em questão.',
      en: 'Review the proposal and deltas for the change at hand.',
      es: 'Revise la propuesta y los deltas del cambio en cuestión.',
    },
  },
  'spec-kit': {
    name: 'GitHub Spec Kit', url: 'https://github.com/github/spec-kit',
    product: {
      pt: 'Consulte a constituição e a spec relevante.',
      en: 'Consult the constitution and relevant spec.',
      es: 'Consulte la constitución y la spec pertinente.',
    },
    run: {
      pt: 'Confira a spec, o plano e as tarefas da feature.',
      en: 'Check the feature spec, plan and tasks.',
      es: 'Revise la spec, el plan y las tareas de la funcionalidad.',
    },
  },
  tlc: {
    name: 'Tech Leads Club', url: 'https://github.com/tech-leads-club/agent-skills',
    product: {
      pt: 'Consulte os requisitos e as decisões da feature.',
      en: 'Consult the feature requirements and decisions.',
      es: 'Consulte los requisitos y las decisiones de la funcionalidad.',
    },
    run: {
      pt: 'Revise os critérios e a validação da feature.',
      en: 'Review the feature criteria and validation.',
      es: 'Revise los criterios y la validación de la funcionalidad.',
    },
  },
  dotcontext: {
    name: 'Dotcontext (AI Context)', url: 'https://github.com/vinilana/dotcontext',
    plugin: 'dotcontext-mcp',
    product: {
      pt: 'Use os docs e planos relevantes como contexto do produto.',
      en: 'Use the relevant docs and plans as product context.',
      es: 'Use los docs y planes pertinentes como contexto del producto.',
    },
    run: {
      pt: 'Consulte o plano e o contexto técnico da mudança.',
      en: 'Consult the plan and technical context for the change.',
      es: 'Consulte el plan y el contexto técnico del cambio.',
    },
  },
};

export function integrationHints({ target, language, intent }) {
  return Object.entries(inspectIntegrations(target)).map(([id, paths]) => {
    const { name, url, product, run, plugin } = methods[id];
    return { id, name, url, paths, instruction: (intent === 'product' ? product : run)[language], ...(plugin ? { plugin } : {}) };
  });
}

// The two ways to get back the state file a clone of an earlier hub lacks.
export function earlierStateSteps({ target, language, statePath, platform = process.platform }) {
  const strings = messages[language] || messages.en;
  const recreate = `${platform === 'win32' ? '& ' : ''}${releaseCommandFor(lastEarlierRelease)} init --yes --agents <agents> --lang <pt|en|es> --target <empty-folder>`;
  return [
    { label: strings.stateCopy, instruction: strings.stateCopyHow(statePath), command: nextCommand('update --dry-run', target, language, platform), stage: 'review' },
    { label: strings.stateRecreate, instruction: strings.stateRecreateHow(statePath, lastEarlierRelease), command: recreate, stage: 'review' },
  ];
}

export function integrationNext({ target, language }, intent) {
  return {
    label: messages[language].integrations,
    command: nextCommand(intent ? `next --integrations --intent ${intent}` : 'next --integrations', target, language),
    stage: 'context',
  };
}
