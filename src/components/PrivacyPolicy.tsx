
import { ShieldCheck, Eye, Lock, FileText, Scale, Info } from 'lucide-react';

interface PrivacyPolicyProps {
  hideHeader?: boolean;
}

export default function PrivacyPolicy({ hideHeader = false }: PrivacyPolicyProps) {
  return (
    <div className={`flex-1 space-y-8 max-w-4xl mx-auto w-full text-slate-350 ${hideHeader ? 'p-4 md:p-6' : 'p-6 lg:p-8 overflow-y-auto'}`}>
      {/* Header */}
      {!hideHeader && (
        <div className="border-b border-slate-900 pb-6">
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 font-sans">
            <ShieldCheck className="h-6.5 w-6.5 text-violet-400" />
            Política de Privacidade (RGPD)
          </h2>
          <p className="text-slate-500 text-xs mt-1">Última atualização: 2 de Junho de 2026 • Em conformidade com o Regulamento (UE) 2016/679 (RGPD) e a Lei n.º 58/2019 (Portugal)</p>
        </div>
      )}

      {/* Content */}
      <div className="glass-panel p-6 md:p-8 rounded-3xl space-y-6 leading-relaxed text-xs md:text-sm">
        
        {/* Google OAuth Scope Statement */}
        <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20 space-y-3">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4.5 w-4.5 text-violet-400" />
            <span className="font-extrabold text-slate-100 text-xs uppercase tracking-wider">Declaração de Escopo Google Business Profile API</span>
          </div>
          <p className="text-xs text-slate-400">
            O Conecta Rank utiliza o escopo de autorização <code className="bg-slate-950 px-1.5 py-0.5 rounded font-mono text-violet-400">https://www.googleapis.com/auth/business.manage</code> para permitir que os utilizadores escrevam, agendem postagens e respondam a comentários diretamente nas suas fichas de empresas do Google.
          </p>
          <p className="text-xs font-bold text-emerald-400">
            ⚡ Compromisso de Confidencialidade: Nós não vendemos, partilhamos ou alugamos quaisquer dados comerciais ou informações provenientes do Google Business Profile (GBP) a terceiros. As credenciais e chaves são armazenadas localmente ou na sua conta encriptada do Supabase para o uso estrito das automações que solicitar.
          </p>
        </div>

        <p className="text-slate-400">
          A presente Política de Privacidade regula o tratamento dos dados pessoais dos utilizadores recolhidos no âmbito da utilização da plataforma SaaS **Conecta Rank**, demonstrando o nosso compromisso com o cumprimento do Regulamento Geral sobre a Proteção de Dados (RGPD).
        </p>

        {/* 1. Responsável pelo Tratamento */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Info className="h-4.5 w-4.5 text-violet-400" />
            1. Responsável pelo Tratamento dos Dados
          </h3>
          <p className="text-slate-400 text-xs">
            O responsável pelo tratamento dos seus dados pessoais é o **Conecta Rank**, representado pelo seu operador de infraestrutura em Lisboa, Portugal. Para quaisquer questões relacionadas com a proteção de dados, poderá contactar-nos através do e-mail: <a href="mailto:privacidade@conectarank.com" className="text-violet-400 hover:underline">privacidade@conectarank.com</a>.
          </p>
        </div>

        {/* 2. Dados Recolhidos e Finalidades */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-violet-400" />
            2. Tipologia de Dados e Finalidades do Tratamento
          </h3>
          <p className="text-slate-400">
            Recolhemos e tratamos os seguintes dados pessoais, de acordo com as respetivas finalidades de serviço:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-slate-400 text-xs">
            <li>
              <strong>Dados de Registo e Conta:</strong> Nome completo, endereço de correio eletrónico (e-mail) e palavra-passe encriptada. 
              <br /><em className="text-slate-500">Finalidade:</em> Gestão de conta, autenticação, controlo de planos e suporte ao cliente.
            </li>
            <li>
              <strong>Dados do Perfil Google Business Profile (GBP):</strong> Dados de Nome de Empresa, telefone, freguesia/cidade, morada e coordenadas obtidos através da autorização OAuth.
              <br /><em className="text-slate-500">Finalidade:</em> Permitir a edição local, sincronização de dados e publicação de atualizações diretamente no Google Maps.
            </li>
            <li>
              <strong>Metadados das Imagens (EXIF, IPTC, XMP):</strong>
              <br /><em className="text-slate-500">Nota Importante:</em> O processamento e a gravação de coordenadas GPS em fotos são efetuados de forma **estritamente local no seu navegador** (client-side). As imagens originais não são guardadas ou transferidas para os nossos servidores centrais durante o processo de edição.
            </li>
          </ul>
        </div>

        {/* 3. Base Legal para o Tratamento */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Scale className="h-4.5 w-4.5 text-violet-400" />
            3. Fundamento Jurídico (Base Legal)
          </h3>
          <p className="text-slate-400 text-xs">
            Tratamos os seus dados pessoais com base nos seguintes fundamentos jurídicos do Artigo 6.º do RGPD:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-400 text-xs">
            <li><strong>Execução de Contrato:</strong> Para podermos prestar as funcionalidades acordadas no plano de subscrição (Art. 6.º, n.º 1, alínea b).</li>
            <li><strong>Consentimento:</strong> Para fins específicos onde o consentimento é solicitado, tal como a integração OAuth do Google (Art. 6.º, n.º 1, alínea a).</li>
            <li><strong>Interesse Legítimo:</strong> Para melhorias de segurança da plataforma e suporte ao utilizador (Art. 6.º, n.º 1, alínea f).</li>
          </ul>
        </div>

        {/* 4. Direitos dos Titulares dos Dados */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Eye className="h-4.5 w-4.5 text-violet-400" />
            4. Direitos dos Utilizadores (Titulares dos Dados)
          </h3>
          <p className="text-slate-400 text-xs">
            De acordo com o RGPD, o utilizador tem direito a exercer, a qualquer momento e de forma gratuita, os seguintes direitos:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-400 text-xs">
            <li><strong>Direito de Acesso:</strong> Consultar quais os dados pessoais que possuímos sobre si.</li>
            <li><strong>Direito de Retificação:</strong> Solicitar a correção de dados incorretos ou desatualizados.</li>
            <li><strong>Direito de Apagamento ("Esquecimento"):</strong> Excluir a sua conta e todos os dados registados na plataforma.</li>
            <li><strong>Direito à Oposição e Limitação:</strong> Opor-se a tratamentos específicos ou limitar o seu âmbito em determinadas situações.</li>
            <li><strong>Direito de Portabilidade:</strong> Solicitar um ficheiro com os seus dados em formato estruturado comum.</li>
            <li><strong>Direito de Revogar o Consentimento:</strong> Desconectar o acesso à API do Google Meu Negócio a qualquer momento através das definições da sua conta Google.</li>
          </ul>
          <p className="text-xs text-slate-400 pt-1">
            Para exercer estes direitos, basta enviar um pedido por escrito para <a href="mailto:privacidade@conectarank.com" className="text-violet-400 hover:underline">privacidade@conectarank.com</a>. Caso considere que os seus direitos foram violados, tem o direito de apresentar reclamação à autoridade nacional de controlo — a **CNPD - Comissão Nacional de Proteção de Dados** (<a href="https://www.cnpd.pt" target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">www.cnpd.pt</a>).
          </p>
        </div>

        {/* 5. Segurança e Período de Retenção */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Lock className="h-4.5 w-4.5 text-violet-400" />
            5. Segurança e Retenção dos Dados
          </h3>
          <p className="text-slate-400 text-xs">
            Garantimos o uso de ligações encriptadas (HTTPS/TLS) para toda a transferência de dados e encriptação AES para chaves armazenadas no banco de dados. Os dados são mantidos apenas durante o período necessário para a prestação do serviço contratado ou até que o utilizador solicite a eliminação da sua conta.
          </p>
        </div>

        {/* Footer legal info */}
        <div className="pt-5 border-t border-slate-900 text-[10px] text-slate-500 text-center flex flex-col sm:flex-row justify-between items-center gap-2 font-mono">
          <span>CONECTA RANK • RGPD COMPLIANT</span>
          <span>Lisboa, Portugal 🇵🇹</span>
        </div>

      </div>
    </div>
  );
}
