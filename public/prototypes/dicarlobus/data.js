// Stops and rules: dicarlobus.com. Pescara - Fiumicino times and every price are examples from the 2024 design; the return times are made up for the prototype.
const PLACES = {
  pescara: ['Pescara', 'Piazza della Repubblica'], fiumicino: ['Fiumicino', 'Aeroporto, Terminal T3'], roma: ['Roma', 'Autostazione Tiburtina'],
  vasto: ['Vasto', 'Terminal Bus, via dei Conti Ricci'], vastonord: ['Vasto Nord', 'Area di servizio IP'], sansalvo: ['San Salvo', 'Terminal Bus, via Montegrappa'],
  marina: ['San Salvo Marina', 'Piazzale Arafat'], lanciano: ['Lanciano', 'Polycenter, su richiesta'],
};
const COACH = {
  'pescara fiumicino': [['03:30', '06:25'], ['05:45', '09:10'], ['07:25', '10:45'], ['10:15', '13:40'], ['11:55', '15:00']],
  'fiumicino pescara': [['07:30', '10:40'], ['11:00', '14:15'], ['14:30', '17:45'], ['17:15', '20:20'], ['20:45', '23:50']],
};
const FARE = 19.9;
const PASSES = [['corsa', '1 corsa', 'Un viaggio, valido un anno', 2.3], ['settimanale', 'Settimanale', '5 giorni, corse illimitate', 10.2], ['mensile', 'Mensile', 'Un mese, corse illimitate', 35.9]];
// Castiglione - Vasto, the company's timetable valid from 7 September 2026 (CA-VA-2026.pdf), without the July and August variants. Empty: doesn't stop.
// days: 's' Monday to Saturday, 'v' Monday to Friday, 'n' Saturdays and weekdays without school, 'a' school days.
const PDF = 'https://dicarlobus.com/wp-content/uploads/2026/09/CA-VA-2026.pdf';
const OUT = ['s', 's', 's', 'v', 'v'], BACK = ['s', 'n', 'a', 's', 'v', 'v'];
const LINE = [
  ['castiglione', 'Castiglione', 'Messer Marino', '04:30 06:00 06:30 12:30 20:30', '07:25 14:50 15:40 15:30 18:50 23:25'],
  ['padulo', 'Padulo', '', '04:35 06:05 06:35 12:35 20:35', '07:20 14:45 15:35 15:25 18:45 23:20'],
  ['schiavi', 'Schiavi', 'di Abruzzo', '04:45 06:15 06:45 12:45 20:45', '07:10 14:40 15:25 15:15 18:40 23:10'],
  ['castelguidone', 'Castelguidone', '', '05:00 06:30 07:00 13:00 21:00', '06:55 14:30 15:15 15:00 18:30 22:55'],
  ['canale', 'Canale', '', '05:05 06:35 07:05 13:05 21:05', '06:50 14:25 15:10 14:50 18:20 22:50'],
  ['penna', 'Penna', '', '- 06:40 - - -', '- 14:20 15:05 - 18:10 -'],
  ['trivento', 'Svincolo Trivento', 'SS 650', '- 06:50 - - -', '- 14:15 15:00 - 18:05 -'],
  ['giovanni', 'Svincolo San Giovanni', 'SS 650', '05:15 07:02 07:15 13:15 21:15', '06:40 14:10 - 14:45 18:00 22:40'],
  ['canneto', 'Canneto', '', '05:20 07:05 07:20 13:20 21:20', '06:35 14:05 - 14:40 17:57 22:35'],
  ['salvo', 'Svincolo San Salvo', 'SS 650', '05:30 07:18 07:35 13:30 21:30', '06:25 13:50 - 14:25 17:42 22:25'],
  ['denso', 'Zona industriale', 'Denso', '05:35 07:20 - 13:35 21:35', '06:20 - - 14:20 17:40 22:20'],
  ['prefabbricati', 'Zona industriale', 'Gen. Prefabbricati', '05:37 07:23 - 13:37 21:37', '06:18 - - 14:18 17:35 22:18'],
  ['pilkington', 'Zona industriale', 'Pilkington', '05:40 07:25 - 13:40 21:40', '06:15 - - 14:15 17:30 22:15'],
  ['cantina', 'San Salvo', 'Cantina Sociale', '- 07:28 07:37 - -', '- 13:48 - 14:15 17:28 -'],
  ['gasperi', 'San Salvo', 'Piazza De Gasperi', '- 07:30 - - -', '- - - - 17:25 -'],
  ['buonanotte', 'San Salvo', 'Via Buonanotte', '- - 07:40 - -', '- 13:45 - - - -'],
  ['ssmarina', 'San Salvo Marina', '', '- - - - -', '- - - - 17:22 -'],
  ['stazione', 'Vasto-San Salvo', 'Stazione', '05:45 07:35 - 13:45 21:45', '06:10 - - 14:10 - 22:10'],
  ['vmarina', 'Vasto Marina', '', '05:50 07:40 - 13:50 21:50', '06:05 - - 14:05 17:15 22:05'],
  ['terminal', 'Vasto', 'Terminal Bus', '05:55 07:45 08:00 13:55 21:55', '06:00 13:20 14:20 14:00 17:05 22:00'],
  ['zona167', 'Vasto', 'Zona 167', '- - 08:05 - -', '- 13:10 14:10 - - -'],
].map(([id, name, sub, out, back]) => ({ id, name, sub, out: out.split(' '), back: back.split(' ') }));
