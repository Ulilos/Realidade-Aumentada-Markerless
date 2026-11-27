# RA Campus – Realidade Aumentada Markerless (Atividade 03)

App web de Realidade Aumentada **markerless por geolocalização** que mostra, pela câmera do
celular, um **marcador 3D (map_pin)** sobre cada prédio do campus (Prédios 1, 2, 3, 4 e Anfiteatro)
com o **nome do prédio logo acima** e a distância até ele.

Não precisa instalar nada: abre no navegador do celular (Chrome no Android, Safari no iPhone).

## Estrutura

```
index.html          Página principal (tela inicial, HUD, calibração e cena A-Frame)
css/style.css       Estilos da interface
js/pontos.js        Lista de pontos (nome, latitude, longitude) – EDITE AQUI
js/app.js           Lógica: cria os pinos, calcula distâncias, calibração
assets/map_pin.glb  Marcador 3D (convertido do map_pin.fbx fornecido)
assets/pin.svg      Ícone da tela inicial
lib/                A-Frame 1.3.0 + AR.js 3.4.5 (cópias locais, sem depender de CDN)
```

## Como publicar (precisa de HTTPS para câmera e GPS)

**Opção mais fácil – Netlify Drop**
1. Acesse https://app.netlify.com/drop
2. Arraste a pasta do projeto inteira para a página.
3. Copie o link `https://....netlify.app` gerado – esse é o link do app.

**Opção GitHub Pages**
1. Crie um repositório público no GitHub e envie todos os arquivos.
2. Settings → Pages → Branch `main` / pasta `/ (root)` → Save.
3. O link fica `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Como calibrar os pontos reais (fazer no campus)

As coordenadas em `js/pontos.js` são **aproximadas**. Para gravar as reais:
1. Abra o app no celular, ao ar livre, em frente ao Prédio 1.
2. Aguarde a precisão do GPS (barra do topo) ficar boa (±5 a ±15 m).
3. Toque em **Calibrar** → escolha "Prédio 1" → **Usar minha posição** → **Salvar ponto**.
4. Repita para os demais prédios e o anfiteatro.
5. Toque em **Copiar JSON** e cole o conteúdo em `js/pontos.js` (substituindo a lista),
   depois publique de novo. Assim os pontos ficam fixos para qualquer celular.

O app avisa se dois pontos ficarem a menos de **50 m** um do outro.

## Teste no computador

Rode um servidor local (ex.: `python -m http.server`) e abra
`http://localhost:8000/index.html?sim=-23.2002,-46.9003` – o parâmetro `sim` simula o GPS.
