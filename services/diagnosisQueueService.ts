import { supabase } from '../src/lib/supabase';

export interface QueueImage {
  data: string;
  mimeType: string;
}

export interface DispatchTechnicalPlanParams {
  currentHair: QueueImage;
  referenceHair: QueueImage;
  observations: string;
}

export async function dispatchTechnicalPlanJob({
  currentHair,
  referenceHair,
  observations,
}: DispatchTechnicalPlanParams): Promise<string> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    throw new Error('Não autenticado. Faça login novamente.');
  }

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dispatch-diagnosis`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sessionData.session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        photoBase64: currentHair.data,
        currentPhotoBase64: currentHair.data,
        currentMimeType: currentHair.mimeType,
        referencePhotoBase64: referenceHair.data,
        referenceMimeType: referenceHair.mimeType,
        observations,
        job_kind: 'technical_plan',
        priority: 0,
      }),
    }
  );

  if (!response.ok) {
    let errorMessage = response.statusText;
    try {
      const error = await response.json();
      errorMessage = error.error || error.message || response.statusText;
    } catch {
      // Mantém statusText quando a edge function não retorna JSON
    }
    throw new Error(errorMessage || `Falha ao enfileirar job (${response.status})`);
  }

  const data = await response.json() as { job_id?: string };
  if (!data.job_id) {
    throw new Error('Fila respondeu sem job_id.');
  }

  return data.job_id;
}
