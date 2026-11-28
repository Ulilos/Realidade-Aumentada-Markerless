/*
 * PONTOS DE INTERESSE (POIs) DO CAMPUS
 * ------------------------------------
 * Cada ponto tem: id, nome exibido acima do pino, latitude e longitude.
 *
 * IMPORTANTE: as coordenadas abaixo são APROXIMADAS (só para teste).
 * Para gravar as coordenadas reais:
 *   1. Abra o app no celular, em frente a cada prédio;
 *   2. Toque em "Calibrar" -> escolha o prédio -> "Usar minha posição";
 *   3. Toque em "Copiar JSON" e cole o resultado aqui, substituindo a lista.
 *
 * Regra da atividade: os pontos devem estar a pelo menos 50 m entre si
 * (o app avisa na tela de calibração se dois pontos estiverem mais perto).
 */
window.PONTOS_PADRAO = [
  { id: "id": "predio1",
    "nome": "Prédio 1",
    "lat": -23.214292,
    "lon": -46.891622 },
  {  "id": "predio2",
    "nome": "Prédio 2",
    "lat": -23.212717,
    "lon": -46.892963 },
  { "id": "predio3",
    "nome": "Prédio 3",
    "lat": -23.213963,
    "lon": -46.892858 },
  {  "id": "predio4",
    "nome": "Prédio 4",
    "lat": -23.214308,
    "lon": -46.893279 },
  { "id": "anfiteatro",
    "nome": "Anfiteatro",
    "lat": -23.215239,
    "lon": -46.890922 }
];

// Distância mínima (metros) exigida pela atividade
window.DISTANCIA_MINIMA = 50;
