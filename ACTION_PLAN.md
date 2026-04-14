# 🚀 PLANO DE AÇÃO IMEDIATO

## P1 - FAZER AGORA (Hoje)

### ✅ CONCLUÍDO

- [x] Dark mode no sa-modal (inputs, overlay, dialog)
- [x] Remover botão de agendamento dos cards extras
- [x] Layout de preços para Interior da Bahia

### ⚠️ FAZER HOJE

#### 1. Validar Imagens (5 min)
**Local:** `c:\Users\Diego Soares\Documents\Diego\taxi_transfer\img\`

```
Verificar se existem:
□ farol_da_barra.jpg
□ mercado_modelo.jpg
□ pelorinho.jpg
□ farol_itapoa.jpg
□ cruz_pelorinho.jpg
□ fasano-hotel.jpg
□ wish-hotel.jpg
□ hotel-feras.webp
```

Se alguma estiver faltando, adicionar placeholder:
```html
<div style="width: 100%; height: 300px; background: #ccc; display: flex; align-items: center; justify-content: center;">
  <p>Imagem não encontrada</p>
</div>
```

#### 2. Adicionar Favicon (3 min)

Adicionar antes de `</head>` em index.html:

```html
<link rel="icon" type="image/png" sizes="32x32" href="img/taxi_credenciado.jpeg">
<link rel="icon" type="image/png" sizes="16x16" href="img/taxi_credenciado.jpeg">
<link rel="apple-touch-icon" href="img/taxi_credenciado.jpeg">
```

#### 3. Testar em 3 navegadores (10 min)

**Checklist:**
- [ ] Chrome/Edge (desktop)
- [ ] Firefox (desktop)  
- [ ] Safari/Mobile Safari (mobile)

**Testes que deve fazer:**
1. Abrir page (verificar console para erros)
2. Clicar no toggle de tema (dark/light)
3. Clicar em "Agendar Agora" (deve abrir modal)
4. Preencher formulário no modal
5. Clicar em "Enviar para WhatsApp"
6. Verificar mensagem gerada em wa.me

#### 4. Verificar Links do Header (2 min)

Em index.html, linha ~28:
```html
<a id="contact-whatsapp" href="https://wa.me/5571986606310?text=...">
```

⚠️ **SEGURANÇA:** Este número está público. Considerar:
- [ ] Ocultar atrás de verificação CAPTCHA
- [ ] Ou usar atendente diferente por ambiente (dev/prod)

---

## P2 - SEMANA 1 (Segunda-feira)

### Implementar Service Worker (Cache Offline)

**Arquivo novo:** `sw.js`

```javascript
const CACHE_NAME = 'taxi-v1';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/script.js',
  '/calc.js',
  '/modal_cleanup.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(URLS_TO_CACHE);
    })
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((response) => {
      return response || fetch(e.request);
    })
  );
});
```

**Em index.html, antes de `</body>`:**

```javascript
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
    .catch(err => console.log('SW registration failed:', err));
}
```

### Email Validation (se necessário)

**Em script.js, função de validação:**

```javascript
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}
```

---

## P3 - ROADMAP (Próximos passos)

1. **Git Setup**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Taxi Transfer website"
   git branch -M main
   ```

2. **Deploy em Netlify/Vercel** (grátis)
   - Connect GitHub repo
   - Auto-deploy on push

3. **Analytics (Google)**
   ```html
   <!-- Antes de </head> -->
   <script async src="https://www.googletagmanager.com/gtag/js?id=GA_ID"></script>
   <script>
     window.dataLayer = window.dataLayer || [];
     gtag('js', new Date());
     gtag('config', 'GA_ID');
   </script>
   ```

4. **Rate Limiting para WhatsApp**
   - Máximo 5 agendamentos por minuto por IP
   - Implementar com token bucket ou rate-limit headers

---

## 🔐 CHECKLIST PRÉ-PRODUÇÃO

- [ ] Todas as imagens validadas
- [ ] Favicon adicionado
- [ ] Console sem erros (F12)
- [ ] Responsividade testada (mobile, tablet, desktop)
- [ ] Dark mode funciona em todos os componentes
- [ ] WhatsApp link abre corretamente
- [ ] Formulário valida corretamente
- [ ] Service Worker funcionando (offline mode)
- [ ] Google Analytics integrado
- [ ] Número do WhatsApp mudado ou oculto (SEGURANÇA)
- [ ] HTTPS ativado no servidor
- [ ] CSP headers configurados
- [ ] Meta tags OpenGraph para compartilhamento

---

## 📞 CONTATO E SUPORTE

**Em caso de erro:**

1. Abrir F12 → Console
2. Descrever o erro
3. Informar navegador/versão
4. Enviar print da tela

**Errors comuns:**

❌ "Flatpickr is not defined"
→ Verificar se CDN carregou: https://cdn.jsdelivr.net/npm/flatpickr

❌ "Function not implemented"
→ Verificar se arquivo .js foi carregado: Network tab (F12)

❌ Modal não abre
→ Verificar se há JavaScript error no console

---

**Prioridade:** ⭐⭐⭐⭐⭐ (Alta)
**Duração estimada:** 30 minutos
**Data target:** Hoje
