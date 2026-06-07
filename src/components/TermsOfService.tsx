
import { ShieldCheck, Scale, FileText, CheckCircle, HelpCircle, ExternalLink } from 'lucide-react';

interface TermsOfServiceProps {
  hideHeader?: boolean;
}

export default function TermsOfService({ hideHeader = false }: TermsOfServiceProps) {
  return (
    <div className={`flex-1 space-y-8 max-w-4xl mx-auto w-full text-slate-350 ${hideHeader ? 'p-4 md:p-6' : 'p-6 lg:p-8 overflow-y-auto'}`}>
      {/* Header */}
      {!hideHeader && (
        <div className="border-b border-slate-900 pb-6">
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 font-sans">
            <Scale className="h-6.5 w-6.5 text-violet-400" />
            Termos de Serviço
          </h2>
          <p className="text-slate-500 text-xs mt-1">Última atualização: 2 de Junho de 2026 • Em conformidade com o Decreto-Lei n.º 24/2014 (Portugal) e legislação europeia de consumo</p>
        </div>
      )}

      {/* Content */}
      <div className="glass-panel p-6 md:p-8 rounded-3xl space-y-6 leading-relaxed text-xs md:text-sm">
        
        <p className="text-slate-400">
          Bem-vindo ao Conecta Rank. Ao utilizar o nosso website, plataforma e ferramentas SaaS de automação e Geo-SEO, o utilizador concorda e vincula-se aos seguintes Termos de Serviço.
        </p>

        {/* 1. Uso Aceitável */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <CheckCircle className="h-4.5 w-4.5 text-violet-400" />
            1. Uso Aceitável e Responsabilidade do Utilizador
          </h3>
          <p className="text-slate-400">
            A nossa plataforma disponibiliza ferramentas para melhorar a relevância territorial e a consistência digital do seu negócio. Ao gerir as suas localizações pelo Conecta Rank, o utilizador compromete-se a:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-400 text-xs">
            <li>Não gerar publicações fraudulentas, enganosas, caluniosas ou que violem as Diretrizes de Conteúdo do Google Business Profile.</li>
            <li>Não utilizar coordenadas de GPS forjadas para locais onde o negócio não tenha qualquer representação física ou área de atuação real comprovada.</li>
            <li>Manter a segurança das suas credenciais OAuth e de login na plataforma.</li>
          </ul>
        </div>

        {/* 2. Planos e Subscrições */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-violet-400" />
            2. Faturamento, Planos e Créditos de IA
          </h3>
          <p className="text-slate-400 text-xs">
            O Conecta Rank disponibiliza o plano **Starter** (gratuito, com limites de simulação e créditos locais) e o plano **PRO** (assinatura mensal de €29 ou anual de €239, sujeitos a faturamento automático recorrente através do processador de pagamentos Stripe). O utilizador pode cancelar a renovação da sua assinatura a qualquer momento a partir do menu de Definições, mantendo o acesso até ao termo do ciclo de faturamento ativo.
          </p>
        </div>

        {/* 3. Direito de Livre Resolução (14 Dias de Reembolso) */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-4.5 w-4.5 text-violet-400" />
            3. Direito de Livre Resolução (Reembolso)
          </h3>
          <p className="text-slate-400 text-xs">
            Nos termos do Decreto-Lei n.º 24/2014, o consumidor tem o direito de resolver o contrato (cancelar a subscrição com direito a reembolso) no prazo de **14 dias seguidos**, a contar da data de subscrição do plano PRO, sem necessidade de indicar o motivo.
          </p>
          <p className="text-xs text-rose-400">
            ⚠️ Atenção: Ao iniciar o uso operacional e o consumo efetivo dos créditos de Inteligência Artificial ou ao processar otimizações de Geo-SEO nas imagens da plataforma durante este período, o utilizador consente expressamente no início imediato da prestação do serviço digital, renunciando assim ao direito de livre resolução nos termos da lei.
          </p>
        </div>

        {/* 4. Resolução Alternativa de Litígios (RAL) */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <HelpCircle className="h-4.5 w-4.5 text-violet-400" />
            4. Resolução Alternativa de Litígios de Consumo (RAL)
          </h3>
          <p className="text-slate-400 text-xs">
            Em conformidade com a Lei n.º 144/2015 de Portugal, informamos que em caso de litígio decorrente do presente contrato de serviços digitais, o utilizador consumidor pode recorrer a uma entidade de Resolução Alternativa de Litígios de Consumo (RAL):
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-400 text-xs">
            <li><strong>CNIACC:</strong> Centro Nacional de Informação e Arbitragem de Conflitos de Consumo (<a href="https://www.cniacc.pt" target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">www.cniacc.pt</a>)</li>
            <li><strong>CACCL:</strong> Centro de Arbitragem de Conflitos de Consumo de Lisboa (<a href="http://www.centroarbitragemlisboa.pt" target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">www.centroarbitragemlisboa.pt</a>)</li>
          </ul>
          <p className="text-xs text-slate-400">
            Poderá também aceder à Plataforma Europeia de Resolução de Litígios em Linha (ODR) da Comissão Europeia em: <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline flex inline-flex items-center gap-0.5">https://ec.europa.eu/consumers/odr <ExternalLink className="h-3 w-3" /></a>
          </p>
        </div>

        {/* 5. Livro de Reclamações Eletrónico (Obrigatório em Portugal) */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Scale className="h-4.5 w-4.5 text-violet-400" />
            5. Reclamações e Livro de Reclamações Eletrónico
          </h3>
          <p className="text-slate-400 text-xs">
            De acordo com o Decreto-Lei n.º 156/2005 e alterações em vigor, disponibilizamos o acesso ao **Livro de Reclamações Eletrónico** de Portugal. Poderá apresentar uma reclamação formal acedendo diretamente ao portal oficial:
          </p>
          <div className="pt-1">
            <a 
              href="https://www.livrodereclamacoes.pt" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white hover:bg-slate-800 hover:border-slate-700 transition-all"
            >
              Aceder ao Livro de Reclamações Eletrónico <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>
          </div>
        </div>

        {/* 6. Foro e Jurisdição */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white">6. Lei Aplicável e Foro</h3>
          <p className="text-slate-400 text-xs">
            Estes termos regem-se e são interpretados em conformidade com a legislação portuguesa e europeia aplicável. Para a resolução de litígios decorrentes dos presentes termos, e não havendo conciliação prévia, as partes elegem expressamente como foro competente o **Tribunal da Comarca de Lisboa, Portugal**.
          </p>
        </div>

        {/* Footer legal info */}
        <div className="pt-5 border-t border-slate-900 text-[10px] text-slate-500 text-center flex flex-col sm:flex-row justify-between items-center gap-2 font-mono">
          <span>CONECTA RANK • TERMOS DE SERVIÇO</span>
          <span>Lisboa, Portugal 🇵🇹</span>
        </div>

      </div>
    </div>
  );
}
