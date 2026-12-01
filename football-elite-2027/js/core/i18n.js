// Idiomas: o texto em português é a chave; inglês e espanhol têm tradução.
import { getSettings } from './settings.js';

const EN = {
  'JOGAR': 'PLAY', 'PARTIDA RÁPIDA': 'QUICK MATCH', 'MODO CARREIRA': 'CAREER MODE', 'MODO JOGADOR': 'PLAYER MODE',
  'CAMPEONATOS': 'TOURNAMENTS', 'PERSONALIZAÇÃO': 'CUSTOMIZATION', 'CONFIGURAÇÕES': 'SETTINGS',
  'Jogo instantâneo': 'Instant match', 'Continuar carreira': 'Continue career', 'Continuar Modo Jogador': 'Continue player career',
  'Continuar campeonato': 'Continue tournament', 'Voltar': 'Back', 'Continuar': 'Continue', 'Reiniciar': 'Restart',
  'Sair para o menu principal': 'Quit to main menu', 'Pausa': 'Paused', 'Configurações': 'Settings',
  'Mandante': 'Home', 'Visitante': 'Away', 'Estádio': 'Stadium', 'Horário': 'Time of day', 'Dificuldade': 'Difficulty',
  'Duração do tempo': 'Half length', 'Uniforme': 'Kit', 'Titular': 'Home kit', 'Reserva': 'Away kit',
  'Ataque': 'Attack', 'Meio-campo': 'Midfield', 'Defesa': 'Defence', 'Goleiro': 'Goalkeeper', 'Geral': 'Overall',
  'Jogar partida': 'Kick off', 'Selecionar': 'Select', 'Controle': 'Control', 'Você': 'You', 'CPU': 'CPU',
  'GOOOL!': 'GOAL!', 'assistência': 'assist', 'Pênaltis': 'Penalties', 'Intervalo': 'Half time', 'Fim de jogo': 'Full time',
  'Escanteio': 'Corner', 'Lateral': 'Throw-in', 'Tiro de meta': 'Goal kick', 'Falta': 'Foul', 'Pênalti': 'Penalty',
  'Impedimento': 'Offside', 'Cartão amarelo': 'Yellow card', 'Cartão vermelho': 'Red card', 'Na trave!': 'Off the post!',
  'Que defesa!': 'What a save!', 'Acréscimos': 'Added time', 'Posse de bola': 'Possession', 'Finalizações': 'Shots',
  'No alvo': 'On target', 'Passes': 'Passes', 'Faltas': 'Fouls', 'Escanteios': 'Corners', 'Defesas': 'Saves',
  'Impedimentos': 'Offsides', 'Cartões': 'Cards', 'Estatísticas': 'Statistics', 'Gráficos': 'Graphics', 'Áudio': 'Audio',
  'Controles': 'Controls', 'Câmera': 'Camera', 'Jogo': 'Gameplay', 'Idioma': 'Language', 'Qualidade gráfica': 'Graphics quality',
  'Baixa': 'Low', 'Média': 'Medium', 'Alta': 'High', 'Automática': 'Auto', 'Volume da música': 'Music volume',
  'Volume dos efeitos': 'Effects volume', 'Volume da torcida': 'Crowd volume', 'Narração': 'Commentary',
  'Sensibilidade': 'Sensitivity', 'Zona morta do analógico': 'Stick dead zone', 'Tipo de câmera': 'Camera type',
  'Altura da câmera': 'Camera height', 'Distância da câmera': 'Camera distance', 'Campo de visão': 'Field of view',
  'Transmissão': 'Broadcast', 'Próxima': 'Close', 'Personalizada': 'Custom', 'Sombras': 'Shadows', 'Escala de resolução': 'Resolution scale',
  'Densidade da torcida': 'Crowd density', 'Mostrar FPS': 'Show FPS', 'Vibração': 'Vibration', 'Troca automática': 'Auto switch',
  'Regra de impedimento': 'Offside rule', 'Radar': 'Radar', 'Nomes dos jogadores': 'Player names', 'Teclado': 'Keyboard',
  'Toque': 'Touch', 'Ajustar controles de toque': 'Edit touch controls', 'Tamanho dos botões': 'Button size',
  'Opacidade dos botões': 'Button opacity', 'Restaurar padrão': 'Restore defaults', 'Pressione uma tecla...': 'Press a key...',
  'Amador': 'Amateur', 'Semiprofissional': 'Semi-Pro', 'Profissional': 'Professional', 'Classe Mundial': 'World Class', 'Lendário': 'Legendary',
  'Carregando': 'Loading', 'Dica': 'Tip', 'Sim': 'Yes', 'Não': 'No', 'Salvar': 'Save', 'Cancelar': 'Cancel', 'Confirmar': 'Confirm',
  'Elenco': 'Squad', 'Tática': 'Tactics', 'Transferências': 'Transfers', 'Finanças': 'Finances', 'Calendário': 'Calendar',
  'Classificação': 'Table', 'Artilharia': 'Top scorers', 'Assistências': 'Assists', 'Troféus': 'Trophies', 'Notícias': 'News',
  'Próximo jogo': 'Next match', 'Simular': 'Simulate', 'Jogar': 'Play', 'Orçamento': 'Budget', 'Salários': 'Wages',
  'Contratar': 'Sign', 'Vender': 'Sell', 'Renovar': 'Renew', 'Formação': 'Formation', 'Estilo': 'Style',
  'Equilibrado': 'Balanced', 'Ofensivo': 'Attacking', 'Defensivo': 'Defensive', 'Temporada': 'Season',
  'Pausar': 'Pause', 'Passe': 'Pass', 'Chute': 'Shoot', 'Lançamento': 'Through', 'Cruzamento': 'Cross', 'Corrida': 'Sprint',
  'Drible': 'Skill', 'Trocar': 'Switch', 'Carrinho': 'Slide', 'Desarme': 'Tackle', 'Pressão': 'Press', 'Marcação': 'Contain',
  'Passe longo': 'Long pass', 'Colocado': 'Finesse', 'Forte': 'Power',
  'Passe (J / A) para dar a saída': 'Pass (J / A) to kick off',
  'Lateral: direção + Passe (curto) ou Passe longo': 'Throw-in: direction + Pass (short) or Long pass',
  'Escanteio: mire e Cruzar (L / X) · Passe curto (J / A)': 'Corner: aim and Cross (L / X) · Short pass (J / A)',
  'Tiro de meta: mire e Passe longo (L) · Passe curto (J)': 'Goal kick: aim and Long pass (L) · Short pass (J)',
  'Pênalti: mire com a direção e segure Chute (K / B) para a força': 'Penalty: aim with direction, hold Shoot (K / B) for power',
  'Falta: mire, segure Chute (K) ou Colocado (O) · Passe (J)': 'Free kick: aim, hold Shoot (K) or Finesse (O) · Pass (J)',
  'Falta: Passe (J) · Lançamento (I) · Passe longo (L)': 'Free kick: Pass (J) · Through (I) · Long pass (L)',
  'Goleiro: segure a direção para escolher o canto': 'Keeper: hold a direction to pick a side',
};

const ES = {
  'JOGAR': 'JUGAR', 'PARTIDA RÁPIDA': 'PARTIDO RÁPIDO', 'MODO CARREIRA': 'MODO CARRERA', 'MODO JOGADOR': 'MODO JUGADOR',
  'CAMPEONATOS': 'TORNEOS', 'PERSONALIZAÇÃO': 'PERSONALIZACIÓN', 'CONFIGURAÇÕES': 'AJUSTES',
  'Jogo instantâneo': 'Partido instantáneo', 'Continuar carreira': 'Continuar carrera', 'Continuar Modo Jogador': 'Continuar carrera de jugador',
  'Continuar campeonato': 'Continuar torneo', 'Voltar': 'Volver', 'Continuar': 'Continuar', 'Reiniciar': 'Reiniciar',
  'Sair para o menu principal': 'Salir al menú principal', 'Pausa': 'Pausa', 'Configurações': 'Ajustes',
  'Mandante': 'Local', 'Visitante': 'Visitante', 'Estádio': 'Estadio', 'Horário': 'Horario', 'Dificuldade': 'Dificultad',
  'Duração do tempo': 'Duración de cada tiempo', 'Uniforme': 'Equipación', 'Titular': 'Local', 'Reserva': 'Visitante',
  'Ataque': 'Ataque', 'Meio-campo': 'Mediocampo', 'Defesa': 'Defensa', 'Goleiro': 'Portero', 'Geral': 'Media',
  'Jogar partida': 'Jugar partido', 'Selecionar': 'Elegir', 'Controle': 'Control', 'Você': 'Tú',
  'GOOOL!': '¡GOOOL!', 'assistência': 'asistencia', 'Pênaltis': 'Penaltis', 'Intervalo': 'Descanso', 'Fim de jogo': 'Final del partido',
  'Escanteio': 'Córner', 'Lateral': 'Saque de banda', 'Tiro de meta': 'Saque de puerta', 'Falta': 'Falta', 'Pênalti': 'Penalti',
  'Impedimento': 'Fuera de juego', 'Cartão amarelo': 'Tarjeta amarilla', 'Cartão vermelho': 'Tarjeta roja', 'Na trave!': '¡Al palo!',
  'Que defesa!': '¡Qué parada!', 'Acréscimos': 'Tiempo añadido', 'Posse de bola': 'Posesión', 'Finalizações': 'Tiros',
  'No alvo': 'A puerta', 'Passes': 'Pases', 'Faltas': 'Faltas', 'Escanteios': 'Córners', 'Defesas': 'Paradas',
  'Estatísticas': 'Estadísticas', 'Gráficos': 'Gráficos', 'Áudio': 'Audio', 'Controles': 'Controles', 'Câmera': 'Cámara',
  'Jogo': 'Juego', 'Idioma': 'Idioma', 'Qualidade gráfica': 'Calidad gráfica', 'Baixa': 'Baja', 'Média': 'Media', 'Alta': 'Alta',
  'Automática': 'Automática', 'Volume da música': 'Volumen de la música', 'Volume dos efeitos': 'Volumen de efectos',
  'Volume da torcida': 'Volumen de la afición', 'Narração': 'Narración', 'Sensibilidade': 'Sensibilidad', 'Tipo de câmera': 'Tipo de cámara',
  'Transmissão': 'Televisión', 'Próxima': 'Cercana', 'Personalizada': 'Personalizada',
  'Amador': 'Amateur', 'Semiprofissional': 'Semiprofesional', 'Profissional': 'Profesional', 'Classe Mundial': 'Clase Mundial', 'Lendário': 'Leyenda',
  'Carregando': 'Cargando', 'Dica': 'Consejo', 'Elenco': 'Plantilla', 'Tática': 'Táctica', 'Transferências': 'Fichajes',
  'Finanças': 'Finanzas', 'Calendário': 'Calendario', 'Classificação': 'Clasificación', 'Artilharia': 'Goleadores',
  'Próximo jogo': 'Próximo partido', 'Simular': 'Simular', 'Jogar': 'Jugar', 'Passe': 'Pase', 'Chute': 'Tiro',
  'Lançamento': 'Pase al hueco', 'Cruzamento': 'Centro', 'Corrida': 'Sprint', 'Drible': 'Regate', 'Trocar': 'Cambiar',
  'Carrinho': 'Entrada', 'Desarme': 'Robo', 'Pressão': 'Presión', 'Marcação': 'Contención', 'Passe longo': 'Pase largo',
};

const DICTS = { en: EN, es: ES };

export function t(key) {
  if (!key) return key;
  const lang = getSettings().lang;
  if (lang === 'pt') return key;
  const d = DICTS[lang];
  return (d && d[key]) || key;
}

export const LANGS = [['pt', 'Português (Brasil)'], ['en', 'English'], ['es', 'Español']];
