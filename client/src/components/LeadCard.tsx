import { MessageCircle, Phone, MoreVertical, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LeadCardProps {
  id: string;
  name: string;
  phone: string;
  status: 'leads' | 'atendimento' | 'aguardando' | 'confirmado' | 'em_rota' | 'concluido' | 'venda_feita' | 'venda_perdida';
  product: string;
  lastContact?: string;
  onWhatsApp?: () => void;
  onCall?: () => void;
  onClose?: () => void;
}

const statusConfig = {
  leads: { label: 'Leads', color: 'bg-secondary', icon: AlertCircle },
  atendimento: { label: 'Atendimento', color: 'bg-blue-500', icon: Clock },
  aguardando: { label: 'Aguardando', color: 'bg-yellow-500', icon: Clock },
  confirmado: { label: 'Confirmado', color: 'bg-primary', icon: CheckCircle2 },
  em_rota: { label: 'Em Rota', color: 'bg-purple-500', icon: AlertCircle },
  concluido: { label: 'Concluído', color: 'bg-green-600', icon: CheckCircle2 },
  venda_feita: { label: 'Venda Feita', color: 'bg-green-500', icon: CheckCircle2 },
  venda_perdida: { label: 'Venda Perdida', color: 'bg-red-500', icon: AlertCircle },
};

export default function LeadCard({
  id,
  name,
  phone,
  status,
  product,
  lastContact,
  onWhatsApp,
  onCall,
  onClose,
}: LeadCardProps) {
  const config = statusConfig[status];
  const StatusIcon = config.icon;

  return (
    <div className="bg-card border border-border rounded-lg p-4 hover:shadow-md transition-shadow mb-3">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h4 className="font-semibold text-foreground text-base">{name}</h4>
          <p className="text-sm text-muted-foreground">{phone}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1 px-3 py-1 rounded-full ${config.color} text-white text-xs font-semibold`}>
            <StatusIcon className="w-3 h-3" />
            {config.label}
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground mb-3">
        <span className="font-medium text-foreground">Produto:</span> {product}
      </p>

      {lastContact && (
        <p className="text-xs text-muted-foreground mb-4">
          Último contato: {lastContact}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          onClick={onWhatsApp}
          className="flex-1 h-10 bg-primary hover:bg-primary/90 text-white font-semibold rounded-lg flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4" />
          WhatsApp
        </Button>
        <Button
          onClick={onCall}
          variant="outline"
          className="flex-1 h-10 border-border hover:bg-secondary rounded-lg flex items-center justify-center gap-2"
        >
          <Phone className="w-4 h-4" />
          Ligar
        </Button>
        {status !== 'venda_feita' && status !== 'venda_perdida' && onClose && (
          <Button
            onClick={onClose}
            variant="outline"
            className="h-10 px-4 border-border hover:bg-secondary rounded-lg font-semibold"
          >
            Finalizar
          </Button>
        )}
      </div>
    </div>
  );
}
