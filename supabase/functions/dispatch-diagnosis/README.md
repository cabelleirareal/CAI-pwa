# dispatch-diagnosis Edge Function

Aceita upload de foto de forma assíncrona e enfileira job de diagnóstico para processamento.

## Fluxo

```
Cliente (POST /functions/v1/dispatch-diagnosis)
    ↓ foto + JWT
Edge Function
    ├→ Valida JWT
    ├→ Verifica limite do plano
    ├→ Calcula hash da foto
    ├→ Insere em diagnosis_jobs (status: enqueued)
    └→ Retorna job_id (202 Accepted)
    
Background Workers
    └→ Processam job quando estiver pronto
```

## Requisição

```bash
curl -X POST https://<supabase-project>.supabase.co/functions/v1/dispatch-diagnosis \
  -H "Authorization: Bearer <jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "photoBase64": "iVBORw0KGgoAAAANSUhEUgAA...",
    "priority": 0
  }'
```

## Resposta Sucesso (202 Accepted)

```json
{
  "success": true,
  "job_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "enqueued"
}
```

## Respostas de Erro

### 400 Bad Request
```json
{
  "success": false,
  "error": "Missing photoBase64"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "error": "Invalid token"
}
```

### 429 Too Many Requests (Limite de plano atingido)
```json
{
  "success": false,
  "error": "Daily limit reached (1 diagnoses per day)"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Could not enqueue job"
}
```

## Deploy

```bash
# Local (desenvolvimento)
supabase functions serve

# Production (para ambiente real)
supabase functions deploy dispatch-diagnosis --no-verify-jwt
```

## Variáveis de Ambiente Necessárias

Configurar no Supabase Dashboard → Functions → Environment Variables:

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

## Limites por Plano

| Plano | Diagnósticos/Dia |
|-------|------------------|
| Free | 1 |
| Pro | 20 |
| Enterprise | Ilimitado |

## Cliente TypeScript

```typescript
async function dispatchDiagnosis(photoFile: File): Promise<string> {
  const reader = new FileReader();
  
  return new Promise((resolve, reject) => {
    reader.onload = async (e) => {
      const photoBase64 = (e.target?.result as string).split(',')[1];
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dispatch-diagnosis`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ photoBase64, priority: 0 }),
        }
      );
      
      if (!response.ok) {
        reject(new Error(`${response.status}: ${response.statusText}`));
        return;
      }
      
      const data = await response.json();
      resolve(data.job_id);
    };
    
    reader.readAsDataURL(photoFile);
  });
}
```

## Monitoramento

```sql
-- Ver jobs recentes
SELECT id, user_id, status, created_at 
FROM diagnosis_jobs 
ORDER BY created_at DESC 
LIMIT 10;

-- Ver taxa de erro
SELECT status, COUNT(*) 
FROM diagnosis_jobs 
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY status;
```

## Observações

1. **Sem sincronismo:** Função retorna em ~100-200ms (não espera processamento)
2. **Rate limiting:** Implementado por plano do usuário
3. **Hash de foto:** Armazenado para detecção de duplicatas (cache hit)
4. **Segurança:** Usa JWT + RLS para isolamento de dados
