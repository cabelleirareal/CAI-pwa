/**
 * AbacatePay Service
 * - O checkout é criado por Edge Function (backend) para não expor API key no frontend.
 */

import { supabase } from '../lib/supabase';

export interface Plan {
  id: string;
  name: string;
  price: string;
  description: string;
  features: string[];
  featured?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: '0',
    description: 'Para começar a explorar',
    features: [
      '5 diagnósticos por mês',
      '10 gerações de conteúdo',
      'Chat com IA ilimitado',
      'Histórico por 30 dias',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '49',
    description: 'Para profissionais ativos',
    features: [
      '100 diagnósticos por mês',
      '100 gerações de conteúdo',
      'Chat com IA ilimitado',
      '3 clientes no CRM',
      'Histórico por 6 meses',
      'Export PDF',
    ],
    featured: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: '149',
    description: 'Para salões em crescimento',
    features: [
      'Diagnósticos ilimitados',
      'Conteúdo ilimitado',
      'Chat IA com prioridade',
      'Clientes ilimitados no CRM',
      'Histórico ilimitado',
      'Export PDF + CSV',
      'Suporte prioritário',
    ],
  },
];

interface CheckoutRequest {
  plan: 'pro' | 'enterprise';
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  customerTaxId?: string;
}

interface CheckoutResponse {
  checkoutUrl: string;
  customerId: string;
}

class AbacatepayService {
  async createCheckout(request: CheckoutRequest): Promise<CheckoutResponse> {
    const { data, error } = await supabase.functions.invoke<CheckoutResponse>('create-checkout', {
      body: {
        plan: request.plan,
        userId: request.userId,
        customerName: request.customerName,
        customerEmail: request.customerEmail,
        customerPhone: request.customerPhone,
        customerTaxId: request.customerTaxId,
        returnUrl: `${window.location.origin}/plans?cancelled=true`,
        completionUrl: `${window.location.origin}/plans?success=true`,
      },
    });

    if (error) {
      throw new Error(error.message || 'Erro ao iniciar checkout.');
    }

    if (!data?.checkoutUrl) {
      throw new Error('Resposta inválida do checkout.');
    }

    return data;
  }
}

export const abacatepayService = new AbacatepayService();
