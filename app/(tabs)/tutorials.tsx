import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../../constants/Colors';

interface PieceCardProps {
  icon: string;
  name: string;
  description: string;
  color: string;
}

const PieceCard: React.FC<PieceCardProps> = ({ icon, name, description, color }) => (
  <View style={[styles.pieceCard, { borderLeftColor: color }]}>
    <View style={styles.pieceHeader}>
      <Text style={styles.pieceIcon}>{icon}</Text>
      <Text style={styles.pieceName}>{name}</Text>
    </View>
    <Text style={styles.pieceDescription}>{description}</Text>
  </View>
);

interface SectionCardProps {
  icon: string;
  title: string;
  children: React.ReactNode;
  accentColor?: string;
}

const SectionCard: React.FC<SectionCardProps> = ({ icon, title, children, accentColor = Colors.accent }) => (
  <View style={styles.sectionCard}>
    <View style={[styles.sectionHeader, { backgroundColor: accentColor + '20' }]}>
      <Text style={styles.sectionIcon}>{icon}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={styles.sectionContent}>
      {children}
    </View>
  </View>
);

export default function Tutorials() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerGradient}>
        <Text style={styles.mainTitle}>♛ Tutorial de Ajedrez ♚</Text>
        <Text style={styles.subtitle}>Domina el arte de la estrategia</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Introducción */}
        <SectionCard icon="🎯" title="Objetivo del juego" accentColor="#FF6B6B">
          <Text style={styles.highlightText}>
            El objetivo es dar <Text style={styles.boldText}>jaque mate</Text> al rey del oponente: situarlo bajo ataque 
            sin posibilidad de escape en el siguiente movimiento.
          </Text>
        </SectionCard>

        {/* Tablero */}
        <SectionCard icon="♟️" title="Tablero y disposición" accentColor="#4ECDC4">
          <Text style={styles.normalText}>
            El tablero tiene <Text style={styles.boldText}>8 filas</Text> (1–8) y <Text style={styles.boldText}>8 columnas</Text> (a–h).
          </Text>
          <Text style={styles.normalText}>
            Cada jugador comienza con <Text style={styles.boldText}>16 piezas</Text>: 8 peones, 2 torres, 2 caballos, 2 alfiles, 1 reina y 1 rey.
          </Text>
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>💡 Las blancas siempre mueven primero</Text>
          </View>
        </SectionCard>

        {/* Piezas */}
        <SectionCard icon="👑" title="Movimientos de las piezas" accentColor="#FFD93D">
          <PieceCard 
            icon="♟︎" 
            name="Peón"
            color="#95E1D3"
            description="Avanza 1 casilla (2 en su primer movimiento). Captura en diagonal. Promociona al llegar a la última fila (normalmente a reina). Movimiento especial: en passant."
          />
          
          <PieceCard 
            icon="♜" 
            name="Torre"
            color="#F38181"
            description="Se mueve cualquier número de casillas en horizontal o vertical. Fundamental para enroques y finales."
          />
          
          <PieceCard 
            icon="♞" 
            name="Caballo"
            color="#AA96DA"
            description="Se mueve en forma de L: 2 casillas en una dirección y 1 perpendicular. Única pieza que puede saltar sobre otras."
          />
          
          <PieceCard 
            icon="♝" 
            name="Alfil"
            color="#FCBAD3"
            description="Se mueve cualquier número de casillas en diagonal. Cada alfil permanece en casillas de su color inicial."
          />
          
          <PieceCard 
            icon="♛" 
            name="Reina"
            color="#FFD93D"
            description="La pieza más poderosa. Combina movimientos de torre y alfil: horizontal, vertical y diagonal sin límite."
          />
          
          <PieceCard 
            icon="♚" 
            name="Rey"
            color="#FF6B6B"
            description="Se mueve 1 casilla en cualquier dirección. Su protección es primordial. No puede moverse a casillas atacadas."
          />
        </SectionCard>

        {/* Movimientos especiales */}
        <SectionCard icon="✨" title="Movimientos especiales" accentColor="#A8E6CF">
          <View style={styles.specialMoveBox}>
            <Text style={styles.specialMoveTitle}>🏰 Enroque</Text>
            <Text style={styles.normalText}>
              Movimiento conjunto de rey y torre. Requisitos: ninguna pieza se ha movido, no hay piezas entre ellas, 
              el rey no está en jaque ni pasa por casillas atacadas.
            </Text>
            <Text style={styles.smallText}>• Corto (O-O): hacia torre del flanco de rey</Text>
            <Text style={styles.smallText}>• Largo (O-O-O): hacia torre del flanco de dama</Text>
          </View>

          <View style={styles.specialMoveBox}>
            <Text style={styles.specialMoveTitle}>👻 En Passant</Text>
            <Text style={styles.normalText}>
              Si un peón avanza 2 casillas y pasa junto a un peón rival, este puede capturarlo 
              como si hubiera avanzado solo 1 casilla (solo en el turno inmediato siguiente).
            </Text>
          </View>

          <View style={styles.specialMoveBox}>
            <Text style={styles.specialMoveTitle}>⭐ Promoción</Text>
            <Text style={styles.normalText}>
              Cuando un peón llega a la última fila, se promociona a reina, torre, alfil o caballo 
              (habitualmente reina por ser la pieza más poderosa).
            </Text>
          </View>
        </SectionCard>

        {/* Jaque y mate */}
        <SectionCard icon="⚔️" title="Jaque y jaque mate" accentColor="#FF6B6B">
          <View style={styles.tacticsBox}>
            <Text style={styles.tacticTitle}>⚠️ Jaque</Text>
            <Text style={styles.normalText}>
              El rey está bajo ataque. Debes responder: mover el rey a casilla segura, capturar la pieza atacante 
              o interponer una pieza.
            </Text>
          </View>

          <View style={styles.tacticsBox}>
            <Text style={styles.tacticTitle}>☠️ Jaque Mate</Text>
            <Text style={styles.highlightText}>
              El rey está en jaque y no hay ninguna jugada legal para evitarlo. <Text style={styles.boldText}>¡Fin del juego!</Text>
            </Text>
          </View>
        </SectionCard>

        {/* Tablas */}
        <SectionCard icon="🤝" title="Tablas (empate)" accentColor="#B4B4B4">
          <Text style={styles.normalText}>Situaciones que producen empate:</Text>
          <View style={styles.drawItem}>
            <Text style={styles.drawBullet}>•</Text>
            <Text style={styles.drawText}><Text style={styles.boldText}>Ahogado:</Text> sin estar en jaque, no hay movimientos legales</Text>
          </View>
          <View style={styles.drawItem}>
            <Text style={styles.drawBullet}>•</Text>
            <Text style={styles.drawText}><Text style={styles.boldText}>Repetición triple:</Text> la misma posición se repite 3 veces</Text>
          </View>
          <View style={styles.drawItem}>
            <Text style={styles.drawBullet}>•</Text>
            <Text style={styles.drawText}><Text style={styles.boldText}>Regla de los 50 movimientos:</Text> sin capturas ni movimientos de peón</Text>
          </View>
          <View style={styles.drawItem}>
            <Text style={styles.drawBullet}>•</Text>
            <Text style={styles.drawText}><Text style={styles.boldText}>Material insuficiente:</Text> imposible dar mate con las piezas restantes</Text>
          </View>
        </SectionCard>

        {/* Notación */}
        <SectionCard icon="📝" title="Notación algebraica" accentColor="#A8DADC">
          <Text style={styles.normalText}>Las casillas se nombran: columna + fila (ej. e4, a1)</Text>
          <View style={styles.notationBox}>
            <Text style={styles.notationItem}>e4 → Peón a e4</Text>
            <Text style={styles.notationItem}>Nf3 → Caballo a f3</Text>
            <Text style={styles.notationItem}>Bxe5 → Alfil captura en e5</Text>
            <Text style={styles.notationItem}>O-O → Enroque corto</Text>
            <Text style={styles.notationItem}>O-O-O → Enroque largo</Text>
            <Text style={styles.notationItem}>e8=Q → Promoción a reina</Text>
          </View>
        </SectionCard>

        {/* Consejos */}
        <SectionCard icon="💡" title="Principios fundamentales" accentColor="#FFD93D">
          <View style={styles.tipBox}>
            <Text style={styles.tipIcon}>🎯</Text>
            <Text style={styles.tipText}>Controla el centro (e4, d4, e5, d5)</Text>
          </View>
          <View style={styles.tipBox}>
            <Text style={styles.tipIcon}>⚡</Text>
            <Text style={styles.tipText}>Desarrolla piezas menores antes que la reina</Text>
          </View>
          <View style={styles.tipBox}>
            <Text style={styles.tipIcon}>🛡️</Text>
            <Text style={styles.tipText}>Enroca temprano para proteger tu rey</Text>
          </View>
          <View style={styles.tipBox}>
            <Text style={styles.tipIcon}>🚫</Text>
            <Text style={styles.tipText}>Evita mover la misma pieza varias veces en la apertura</Text>
          </View>
          <View style={styles.tipBox}>
            <Text style={styles.tipIcon}>🔍</Text>
            <Text style={styles.tipText}>Siempre revisa amenazas del rival antes de mover</Text>
          </View>
        </SectionCard>

        {/* Tiempo */}
        <SectionCard icon="⏱️" title="Juego por tiempo" accentColor="#E76F51">
          <Text style={styles.normalText}>
            En partidas con reloj, cada jugador tiene un tiempo total. Al hacer un movimiento, 
            tu reloj se detiene y el del rival comienza.
          </Text>
          <View style={styles.timeBox}>
            <Text style={styles.timeType}>⚡ Blitz:</Text>
            <Text style={styles.timeDesc}>Partidas rápidas (3-5 min)</Text>
          </View>
          <View style={styles.timeBox}>
            <Text style={styles.timeType}>🏃 Rápidas:</Text>
            <Text style={styles.timeDesc}>10-25 minutos por jugador</Text>
          </View>
          <View style={styles.timeBox}>
            <Text style={styles.timeType}>🐌 Clásicas:</Text>
            <Text style={styles.timeDesc}>30+ minutos, a veces horas</Text>
          </View>
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>💡 Incremento Fischer: suma segundos tras cada movimiento</Text>
          </View>
        </SectionCard>

        {/* Recursos */}
        <SectionCard icon="📚" title="Continúa aprendiendo" accentColor="#9B59B6">
          <View style={styles.resourceBox}>
            <Text style={styles.resourceIcon}>🧩</Text>
            <Text style={styles.resourceText}>Resuelve puzzles tácticos diariamente</Text>
          </View>
          <View style={styles.resourceBox}>
            <Text style={styles.resourceIcon}>♟️</Text>
            <Text style={styles.resourceText}>Practica partidas cortas y analiza tus errores</Text>
          </View>
          <View style={styles.resourceBox}>
            <Text style={styles.resourceIcon}>📖</Text>
            <Text style={styles.resourceText}>Estudia aperturas, finales y estrategia</Text>
          </View>
          <View style={styles.resourceBox}>
            <Text style={styles.resourceIcon}>👨‍🏫</Text>
            <Text style={styles.resourceText}>Revisa partidas de grandes maestros</Text>
          </View>
        </SectionCard>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerQuote}>
            "El ajedrez es la gimnasia de la inteligencia"
          </Text>
          <Text style={styles.footerAuthor}>— Johann Wolfgang von Goethe</Text>
        </View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  headerGradient: {
    backgroundColor: Colors.secondary,
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderBottomWidth: 3,
    borderBottomColor: Colors.accent,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.accent,
    textAlign: 'center',
    marginBottom: 4,
    letterSpacing: 1,
    textShadowColor: 'rgba(255, 215, 0, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
  
  // Section Cards
  sectionCard: {
    backgroundColor: Colors.secondary,
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  sectionIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
    flex: 1,
  },
  sectionContent: {
    padding: 16,
  },
  
  // Piece Cards
  pieceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  pieceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  pieceIcon: {
    fontSize: 28,
    marginRight: 10,
  },
  pieceName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  pieceDescription: {
    fontSize: 14,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
  
  // Text Styles
  highlightText: {
    fontSize: 15,
    color: Colors.text.primary,
    lineHeight: 22,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
  },
  boldText: {
    fontWeight: 'bold',
    color: Colors.accent,
  },
  normalText: {
    fontSize: 14,
    color: Colors.text.secondary,
    lineHeight: 21,
    marginBottom: 8,
  },
  smallText: {
    fontSize: 13,
    color: Colors.text.secondary,
    lineHeight: 19,
    marginLeft: 12,
    marginTop: 4,
  },
  
  // Info Box
  infoBox: {
    backgroundColor: 'rgba(78, 205, 196, 0.15)',
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#4ECDC4',
  },
  infoText: {
    fontSize: 13,
    color: Colors.text.primary,
    fontStyle: 'italic',
  },
  
  // Special Moves
  specialMoveBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
  },
  specialMoveTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.accent,
    marginBottom: 8,
  },
  
  // Tactics
  tacticsBox: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
  },
  tacticTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B6B',
    marginBottom: 8,
  },
  
  // Draws
  drawItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingLeft: 8,
  },
  drawBullet: {
    fontSize: 16,
    color: Colors.accent,
    marginRight: 8,
    marginTop: 2,
  },
  drawText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
  
  // Notation
  notationBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    padding: 14,
    marginTop: 10,
  },
  notationItem: {
    fontSize: 14,
    color: Colors.text.primary,
    fontFamily: 'monospace',
    marginBottom: 6,
    paddingVertical: 4,
  },
  
  // Tips
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 217, 61, 0.1)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  tipIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    lineHeight: 20,
  },
  
  // Time
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingLeft: 8,
  },
  timeType: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.accent,
    width: 100,
  },
  timeDesc: {
    fontSize: 14,
    color: Colors.text.secondary,
    flex: 1,
  },
  
  // Resources
  resourceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(155, 89, 182, 0.15)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  resourceIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  resourceText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    lineHeight: 20,
  },
  
  // Footer
  footer: {
    marginTop: 30,
    padding: 20,
    backgroundColor: 'rgba(255, 215, 0, 0.08)',
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  footerQuote: {
    fontSize: 16,
    fontStyle: 'italic',
    color: Colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
  },
  footerAuthor: {
    fontSize: 13,
    color: Colors.accent,
    fontWeight: '600',
  },
});

