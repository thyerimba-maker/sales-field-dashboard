import { useState } from 'react';
import { BarChart3, Users, DollarSign, TrendingUp, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import DashboardLayout from '@/components/DashboardLayout';
import MetricsCard from '@/components/MetricsCard';
import FunnelStage from '@/components/FunnelStage';
import LeadCard from '@/components/LeadCard';
import NewLeadModal, { LeadFormData } from '@/components/NewLeadModal';
import FilterBar from '@/components/FilterBar';
import ReportModal, { ReportConfig } from '@/components/ReportModal';
import { generateSalesReport } from '@/lib/pdfGenerator';

export default function Dashboard() {
  const [modalOpen, setModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [leads, setLeads] = useState([
    {
      id: '1',
      name: 'Ana Souza',
      phone: '(11) 99999-1111',
      status: 'confirmado' as const,
      product: 'Combo Premium',
      lastContact: 'Hoje às 14:30',
    },
    {
      id: '2',
      name: 'Marcos Lima',
      phone: '(11) 99999-2222',
      status: 'aguardando' as const,
      product: 'Produto Standard',
      lastContact: 'Ontem às 10:15',
    },
    {
      id: '3',
      name: 'Carla Mendes',
      phone: '(11) 99999-3333',
      status: 'atendimento' as const,
      product: 'Pacote Completo',
      lastContact: 'Há 2 dias',
    },
    {
      id: '4',
      name: 'Roberto Costa',
      phone: '(11) 99999-4444',
      status: 'leads' as const,
      product: 'Avaliação',
      lastContact: 'Há 3 dias',
    },
  ]);

  const funnelData = [
    { stage: 'Leads', count: 45, color: 'secondary' as const },
    { stage: 'Atendimento', count: 28, color: 'secondary' as const },
    { stage: 'Aguardando', count: 18, color: 'accent' as const },
    { stage: 'Confirmado', count: 12, color: 'primary' as const },
    { stage: 'Em Rota', count: 8, color: 'primary' as const },
    { stage: 'Concluído', count: 5, color: 'primary' as const },
  ];

  const handleWhatsApp = (phone: string) => {
    const message = encodeURIComponent('Olá! Tudo bem?');
    window.open(`https://wa.me/${phone.replace(/\D/g, '')}?text=${message}`, '_blank');
  };

  const handleCall = (phone: string) => {
    window.open(`tel:${phone}`, '_blank');
  };

  const handleAddLead = (data: LeadFormData) => {
    const newLead = {
      id: String(leads.length + 1),
      name: data.name,
      phone: data.phone,
      status: 'leads' as const,
      product: data.product,
      lastContact: 'Agora',
    };
    setLeads((prev) => [newLead, ...prev]);
    toast.success(`Lead "${data.name}" adicionado com sucesso!`);
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      lead.name.toLowerCase().includes(searchValue.toLowerCase()) ||
      lead.phone.includes(searchValue);
    const matchesStatus = !selectedStatus || lead.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const handleExportReport = async (config: ReportConfig) => {
    setIsGeneratingReport(true);
    try {
      const salesData = {
        metrics: {
          salestoday: 2840,
          newLeads: 12,
          conversionRate: 8.5,
          activeLeads: 28,
          weeklyTarget: 15000,
          monthlyTarget: 60000,
        },
        funnel: funnelData.map((item) => ({
          stage: item.stage,
          count: item.count,
          percentage: (item.count / 116) * 100,
        })),
        leads: leads,
      };

      await generateSalesReport(salesData, config);
      toast.success('Relatório exportado com sucesso!');
      setReportModalOpen(false);
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Erro ao gerar relatório');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  return (
    <DashboardLayout title="Dashboard de Vendas">
      {/* Hero Section */}
      <div className="mb-8 rounded-lg overflow-hidden bg-gradient-to-r from-primary/20 to-primary/10 border border-primary/30 p-6">
        <h1 className="text-3xl font-bold text-foreground mb-2">Bem-vindo, Vendedor!</h1>
        <p className="text-muted-foreground">Acompanhe seu desempenho em tempo real e gerencie seus leads com eficiência.</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
        <MetricsCard
          icon={DollarSign}
          label="Vendas Hoje"
          value="R$ 2.840,00"
          subtext="Meta: R$ 5.000,00"
          trend="up"
          trendValue="12%"
        />
        <MetricsCard
          icon={Users}
          label="Novos Leads"
          value="12"
          subtext="Esta semana"
          trend="up"
          trendValue="8%"
        />
        <MetricsCard
          icon={TrendingUp}
          label="Taxa de Conversão"
          value="8.5%"
          subtext="Média: 7.2%"
          trend="up"
          trendValue="1.3%"
        />
        <MetricsCard
          icon={BarChart3}
          label="Leads Ativos"
          value="28"
          subtext="Aguardando ação"
          trend="neutral"
          trendValue="0%"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Funnel Section */}
        <div className="lg:col-span-2">
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-foreground">Funil de Vendas</h2>
              <span className="text-sm text-muted-foreground">Total: 116 leads</span>
            </div>

            <div className="space-y-4">
              {funnelData.map((item) => (
                <FunnelStage
                  key={item.stage}
                  stage={item.stage}
                  count={item.count}
                  total={116}
                  color={item.color}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="text-xl font-bold text-foreground mb-4">Ações Rápidas</h2>
          
          <div className="space-y-3">
            <Button
              onClick={() => setModalOpen(true)}
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-semibold rounded-lg flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Novo Lead
            </Button>
            
            <Button
              onClick={() => setReportModalOpen(true)}
              variant="outline"
              className="w-full h-12 border-border hover:bg-secondary rounded-lg font-semibold"
            >
              Relatório Diário
            </Button>
            
            <Button variant="outline" className="w-full h-12 border-border hover:bg-secondary rounded-lg font-semibold">
              Configurações
            </Button>
          </div>

          {/* Stats Box */}
          <div className="mt-6 pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground mb-3">Meta de Hoje</p>
            <div className="bg-secondary/50 rounded-lg p-4">
              <p className="text-2xl font-bold text-primary mb-1">R$ 2.840</p>
              <p className="text-xs text-muted-foreground">de R$ 5.000</p>
              <div className="mt-3 h-2 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: '56.8%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Leads Section */}
      <div className="mt-8">
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">Leads Prioritários</h2>
            <span className="text-sm text-muted-foreground">{leads.length} leads</span>
          </div>

          <FilterBar
            searchValue={searchValue}
            onSearchChange={setSearchValue}
            selectedStatus={selectedStatus}
            onStatusChange={setSelectedStatus}
          />

          <div className="space-y-2">
            {filteredLeads.length > 0 ? (
              filteredLeads.map((lead) => (
              <LeadCard
                key={lead.id}
                {...lead}
                onWhatsApp={() => handleWhatsApp(lead.phone)}
                onCall={() => handleCall(lead.phone)}
              />
            ))
            ) : (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-muted-foreground">Nenhum lead encontrado</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* New Lead Modal */}
      <NewLeadModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSubmit={handleAddLead}
      />

      {/* Report Modal */}
      <ReportModal
        open={reportModalOpen}
        onOpenChange={setReportModalOpen}
        onExport={handleExportReport}
        isLoading={isGeneratingReport}
      />
    </DashboardLayout>
  );
}
