export function buildWhatsAppLink(phone, message) {
  const digits = (phone || '').replace(/\D/g, '');
  const encoded = encodeURIComponent(message || '');
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function getContextWhatsAppMessage(context, currentUser, targetPlayer, extra = {}) {
  const targetName = targetPlayer?.firstName || targetPlayer?.nickname || 'du';
  const myName = currentUser?.nickname || 'ein Clubmitglied';

  switch (context) {
    case 'league_match':
      return `Hoi ${targetName}, ich bin ${myName} – wollen wir unser Liga-Spiel (${
        extra.leagueName || 'Monatsliga'
      } · ${extra.seasonLabel || ''}) diese Woche in der Halle spielen?`;
    case 'league_reminder':
      return `Hoi ${targetName}, kleine Erinnerung von ${myName}: Unser Liga-Spiel im ${
        extra.seasonLabel || ''
      } steht noch aus (noch ${extra.daysRemaining ?? ''} Tage bis Monatsende). Wann passt es dir?`;
    case 'league_table':
      return `Hoi ${targetName}, ich bin ${myName} aus ${
        extra.leagueName || 'der Monatsliga'
      } – hast du Lust, uns bald für unser Liga-Match oder ein Einspielen in der Halle zu treffen?`;
    case 'league_paused':
      return `Hoi ${targetName}, ich bin ${myName} aus dem Club – auch wenn du diesen Monat in der Liga pausierst: Hast du Lust auf ein lockeres Match in der Halle?`;
    // Spielerkarte: leagueName ist hier die eigene Liga des Absenders
    case 'card_match':
      return `Hoi ${targetName}, ich bin ${myName}. Wann passt dir unser ${extra.month}-Spiel?`;
    case 'card_casual':
      return `Hoi ${targetName}, ich bin ${myName} aus ${
        extra.leagueName || 'dem Club'
      }. Hast du Lust auf ein lockeres Spiel in der Halle?`;
    // Neuzugang oder Comeback in „Meine Spiele“, vor dem eigenen Start in der Liga
    case 'training':
      return `Hoi ${targetName}, ich bin ${myName} ${
        extra.isNew ? 'und neu in der KONGLeague' : 'aus dem Club'
      }. Hast du Lust, zusammen in der Halle zu trainieren?`;
    default:
      return `Hoi ${targetName}, ich bin ${myName} aus unserem Tischtennis-Club!`;
  }
}
