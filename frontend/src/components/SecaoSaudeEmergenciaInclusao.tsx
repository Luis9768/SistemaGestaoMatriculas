'use client';

import React from 'react';
import { HeartPulse, PhoneCall, Pill, HeartHandshake } from 'lucide-react';

export interface SaudeEmergenciaInclusaoState {
  genero: string;
  contatoEmergencia: string;
  possuiProblemaSaude: boolean;
  problemaSaudeDetalhe: string;
  usoMedicacao: boolean;
  usoMedicacaoDetalhe: string;
  pcd: boolean;
  pcdDetalhe: string;
  neurodiverso: boolean;
  neurodiversoDetalhe: string;
}

interface SecaoSaudeEmergenciaInclusaoProps {
  idPrefix: string;
  value: SaudeEmergenciaInclusaoState;
  onChange: (patch: Partial<SaudeEmergenciaInclusaoState>) => void;
  showGenero?: boolean;
  compact?: boolean;
}

const GENERO_OPCOES = [
  'Mulher Cisgênero',
  'Homem Cisgênero',
  'Mulher Transgênero / Travesti',
  'Homem Transgênero',
  'Pessoa Não-Binária',
  'Feminino',
  'Masculino',
  'Não-binário',
  'Travesti / Mulher Trans',
  'Homem Trans',
  'Outro',
  'Prefiro não informar',
];

/**
 * Seção unificada de Saúde, Contato de Emergência e Acessibilidade/Inclusão.
 * Reutilizada em todos os fluxos de cadastro, matrícula e edição do aluno.
 */
export function SecaoSaudeEmergenciaInclusao({
  idPrefix,
  value,
  onChange,
  showGenero = true,
  compact = false,
}: SecaoSaudeEmergenciaInclusaoProps) {
  const inputBase = compact
    ? 'w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition'
    : 'w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition';

  const cardPad = compact ? 'p-3' : 'p-3.5 sm:p-4';

  return (
    <div className="space-y-3.5 pt-2 border-t border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs sm:text-sm">
        <HeartPulse className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
        <span>Saúde, Emergência & Acessibilidade</span>
      </div>

      {/* Contato de Emergência + Identidade de Gênero */}
      <div className={`grid grid-cols-1 ${showGenero ? 'sm:grid-cols-2' : ''} gap-3 text-xs`}>
        <div>
          <label
            htmlFor={`${idPrefix}-contato-emergencia`}
            className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 mb-1"
          >
            <PhoneCall className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>Contato de Emergência (Nome, Parentesco e Telefone)</span>
          </label>
          <input
            id={`${idPrefix}-contato-emergencia`}
            type="text"
            placeholder="Ex: Maria (Mãe) - (11) 98888-7777"
            value={value.contatoEmergencia}
            onChange={(e) => onChange({ contatoEmergencia: e.target.value })}
            className={inputBase}
          />
        </div>

        {showGenero && (
          <div>
            <label
              htmlFor={`${idPrefix}-genero`}
              className="block font-bold text-slate-700 dark:text-slate-300 mb-1"
            >
              Identidade de Gênero
            </label>
            <select
              id={`${idPrefix}-genero`}
              value={value.genero}
              onChange={(e) => onChange({ genero: e.target.value })}
              className={inputBase}
            >
              <option value="">Selecione ou deixe em branco</option>
              {GENERO_OPCOES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Saúde & Medicação */}
      <div className={`${cardPad} rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 space-y-3 text-xs`}>
        <div>
          <label
            htmlFor={`${idPrefix}-problema-saude`}
            className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <input
              id={`${idPrefix}-problema-saude`}
              type="checkbox"
              checked={value.possuiProblemaSaude}
              onChange={(e) => onChange({ possuiProblemaSaude: e.target.checked })}
              className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
            />
            <HeartPulse className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>Possui problema de saúde, alergia ou restrição física/médica?</span>
          </label>
          {value.possuiProblemaSaude && (
            <textarea
              rows={2}
              placeholder="Descreva condições, alergias ou cuidados necessários em aula (ex: Asma, alergia a poeira/látex, epilepsia, lesão articular)"
              value={value.problemaSaudeDetalhe}
              onChange={(e) => onChange({ problemaSaudeDetalhe: e.target.value })}
              className="mt-2 w-full px-3 py-2 bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          )}
        </div>

        <div className="pt-2 border-t border-rose-200/60 dark:border-rose-900/40">
          <label
            htmlFor={`${idPrefix}-uso-medicacao`}
            className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <input
              id={`${idPrefix}-uso-medicacao`}
              type="checkbox"
              checked={value.usoMedicacao}
              onChange={(e) => onChange({ usoMedicacao: e.target.checked })}
              className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
            />
            <Pill className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>Faz uso de medicação contínua ou de emergência?</span>
          </label>
          {value.usoMedicacao && (
            <input
              type="text"
              placeholder="Informe o medicamento e orientação em caso de crise (ex: Bombinha Salbutamol, Insulina)"
              value={value.usoMedicacaoDetalhe}
              onChange={(e) => onChange({ usoMedicacaoDetalhe: e.target.value })}
              className="mt-2 w-full px-3 py-2 bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          )}
        </div>
      </div>

      {/* Inclusão & Acessibilidade (PCD / Neurodivergência) */}
      <div className={`${cardPad} rounded-xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-200/70 dark:border-violet-800/40 space-y-3 text-xs`}>
        <div>
          <label
            htmlFor={`${idPrefix}-pcd`}
            className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <input
              id={`${idPrefix}-pcd`}
              type="checkbox"
              checked={value.pcd}
              onChange={(e) => onChange({ pcd: e.target.checked })}
              className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500"
            />
            <HeartHandshake className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
            <span>Pessoa com Deficiência (PCD)?</span>
          </label>
          {value.pcd && (
            <input
              type="text"
              placeholder="Especifique a deficiência e necessidades de acessibilidade (ex: auditiva, visual, física)"
              value={value.pcdDetalhe}
              onChange={(e) => onChange({ pcdDetalhe: e.target.value })}
              className="mt-2 w-full px-3 py-2 bg-white dark:bg-slate-900 border border-violet-300 dark:border-violet-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
            />
          )}
        </div>

        <div className="pt-2 border-t border-violet-200/50 dark:border-violet-800/30">
          <label
            htmlFor={`${idPrefix}-neuro`}
            className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <input
              id={`${idPrefix}-neuro`}
              type="checkbox"
              checked={value.neurodiverso}
              onChange={(e) => onChange({ neurodiverso: e.target.checked })}
              className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500"
            />
            <span>Estudante Neurodivergente? (TEA, TDAH, Dislexia, etc.)</span>
          </label>
          {value.neurodiverso && (
            <input
              type="text"
              placeholder="Especifique para apoio pedagógico (ex: TEA nível 1, TDAH, Dislexia, Altas Habilidades)"
              value={value.neurodiversoDetalhe}
              onChange={(e) => onChange({ neurodiversoDetalhe: e.target.value })}
              className="mt-2 w-full px-3 py-2 bg-white dark:bg-slate-900 border border-violet-300 dark:border-violet-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
            />
          )}
        </div>
      </div>
    </div>
  );
}
