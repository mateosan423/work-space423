// Temas del apartado «Schreiben» de la mazmorra (redacciones cortas que se califican al terminar).
// Cada tema: tarea en alemán, traducción, nivel, puntos que hay que tratar y expresiones útiles.
(function () {
  G.SchreibThemen = [
    {
      id: 'arbeit-studium', icon: '⚒', level: 'B1', short: 'Arbeit & Studium',
      task: 'Was gefällt Ihnen an Ihrer Arbeit / Ihrem Studium besonders gut?',
      es: '¿Qué es lo que más le gusta de su trabajo / sus estudios?',
      points: ['Was Sie machen (Beruf oder Studium)', 'Was Ihnen besonders gut gefällt und warum', 'Was Ihnen weniger gefällt', 'Ihre Pläne für die Zukunft'],
      words: ['Mir gefällt, dass …', 'Besonders gut finde ich …', 'abwechslungsreich', 'die Kollegen', 'Ich lerne viel.', 'In Zukunft möchte ich …'],
    },
    {
      id: 'vorstellen', icon: '☺', level: 'A1', short: 'Sich vorstellen',
      task: 'Stellen Sie sich vor: Wer sind Sie?',
      es: 'Preséntese: ¿quién es usted?',
      points: ['Name, Alter und Herkunft', 'Wo Sie wohnen', 'Beruf oder Studium', 'Hobbys'],
      words: ['Ich heiße …', 'Ich komme aus …', 'Ich bin … Jahre alt.', 'Ich wohne in …', 'Ich arbeite als …', 'In meiner Freizeit …'],
    },
    {
      id: 'wohnort', icon: '⌂', level: 'A2', short: 'Mein Wohnort',
      task: 'Beschreiben Sie Ihre Stadt oder Ihr Dorf.',
      es: 'Describa su ciudad o su pueblo.',
      points: ['Wo liegt der Ort und wie groß ist er?', 'Was kann man dort machen?', 'Was gefällt Ihnen, was nicht?', 'Möchten Sie dort bleiben?'],
      words: ['Meine Stadt liegt …', 'Es gibt …', 'ruhig / laut', 'die Sehenswürdigkeit', 'Mir gefällt …', 'Leider …'],
    },
    {
      id: 'freizeit', icon: '♫', level: 'A2', short: 'Freizeit & Hobbys',
      task: 'Was machen Sie gern in Ihrer Freizeit?',
      es: '¿Qué le gusta hacer en su tiempo libre?',
      points: ['Ihre Hobbys', 'Wie oft und mit wem?', 'Seit wann machen Sie das?', 'Ein Hobby, das Sie gern lernen möchten'],
      words: ['Ich … gern.', 'am Wochenende', 'zweimal pro Woche', 'mit meinen Freunden', 'seit drei Jahren', 'Ich möchte gern … lernen.'],
    },
    {
      id: 'einladung', icon: '✉', level: 'A2', short: 'E-Mail: Einladung',
      task: 'Schreiben Sie eine E-Mail an einen Freund / eine Freundin: Sie laden ihn/sie zu Ihrem Geburtstag ein.',
      es: 'Escriba un correo a un amigo / una amiga invitándole a su cumpleaños.',
      points: ['Anrede und Gruß', 'Wann und wo ist die Feier?', 'Was wird gemacht?', 'Bitte um Antwort'],
      words: ['Liebe … / Lieber …', 'Ich lade dich … ein.', 'am Samstag um 19 Uhr', 'Hast du Lust?', 'Bitte antworte bis …', 'Viele Grüße'],
    },
    {
      id: 'urlaub', icon: '☀', level: 'A2', short: 'Der letzte Urlaub',
      task: 'Erzählen Sie von Ihrem letzten Urlaub.',
      es: 'Cuente cómo fueron sus últimas vacaciones.',
      points: ['Wohin sind Sie gefahren und mit wem?', 'Was haben Sie gemacht?', 'Wie war das Wetter und das Essen?', 'Was hat Ihnen am besten gefallen?'],
      words: ['Ich bin nach … gefahren.', 'Wir haben … besucht.', 'Das Wetter war …', 'Am besten hat mir … gefallen.', 'zuerst · dann · danach', 'Es war toll!'],
    },
    {
      id: 'winter', icon: '❄', level: 'A2', short: 'Ein Wintertag',
      task: 'Beschreiben Sie einen typischen Wintertag bei Ihnen.',
      es: 'Describa un día típico de invierno donde usted vive.',
      points: ['Wie ist das Wetter?', 'Was ziehen Sie an?', 'Was machen Sie gern im Winter?', 'Mögen Sie den Winter? Warum (nicht)?'],
      words: ['Es schneit.', 'Es ist kalt.', 'der Mantel · die Mütze · der Schal', 'Ich trinke gern heißen Tee.', 'gemütlich', 'weil es …'],
    },
    {
      id: 'essen', icon: '♨', level: 'A2', short: 'Essen & Trinken',
      task: 'Was essen Sie gern? Beschreiben Sie Ihre Essgewohnheiten.',
      es: '¿Qué le gusta comer? Describa sus hábitos de alimentación.',
      points: ['Was Sie zum Frühstück, Mittag- und Abendessen essen', 'Ihr Lieblingsessen', 'Kochen Sie selbst?', 'Ein typisches Gericht aus Ihrem Land'],
      words: ['Zum Frühstück esse ich …', 'Mein Lieblingsessen ist …', 'Ich koche (nicht) gern.', 'lecker', 'gesund', 'In meinem Land isst man …'],
    },
    {
      id: 'deutsch-lernen', icon: '✎', level: 'B1', short: 'Deutsch lernen',
      task: 'Warum lernen Sie Deutsch und wie lernen Sie am besten?',
      es: '¿Por qué aprende alemán y cómo aprende mejor?',
      points: ['Warum Sie Deutsch lernen', 'Was leicht und was schwer ist', 'Wie Sie lernen (Methoden)', 'Ihre Ziele mit der Sprache'],
      words: ['Ich lerne Deutsch, weil …', 'Schwierig finde ich …', 'die Artikel', 'Am besten lerne ich, wenn …', 'Mein Ziel ist es, … zu …', 'deshalb'],
    },
    {
      id: 'handy', icon: '☎', level: 'B1', short: 'Handy & Internet',
      task: 'Welche Rolle spielen das Handy und das Internet in Ihrem Leben?',
      es: '¿Qué papel tienen el móvil e internet en su vida?',
      points: ['Wofür Sie Handy und Internet benutzen', 'Wie viel Zeit Sie damit verbringen', 'Vorteile und Nachteile', 'Ihre Meinung: Könnten Sie ohne leben?'],
      words: ['Ich benutze mein Handy, um … zu …', 'jeden Tag', 'einerseits … andererseits …', 'der Vorteil / der Nachteil', 'Meiner Meinung nach …', 'ohne Handy'],
    },
    {
      id: 'kerker', icon: '☠', level: 'B1', short: 'Die Mazmorra',
      task: 'Sie stehen vor dem Tor einer dunklen Mazmorra. Erzählen Sie, was Sie sehen, hören und fühlen.',
      es: 'Está ante la puerta de una mazmorra oscura. Cuente lo que ve, oye y siente.',
      points: ['Was Sie sehen (das Tor, der Dämon …)', 'Was Sie hören', 'Wie Sie sich fühlen', 'Was Sie als Nächstes machen'],
      words: ['Vor mir steht …', 'Ich höre …', 'Ich habe Angst, aber …', 'dunkel · kalt · unheimlich', 'Plötzlich …', 'Ich öffne die Tür und …'],
    },
  ];

  // Dificultad = extensión mínima y EXP (fácil < normal < difícil)
  G.SchreibStufen = {
    facil: { label: 'Fácil', min: 30, desc: 'Mínimo 30 palabras' },
    normal: { label: 'Normal', min: 60, desc: 'Mínimo 60 palabras' },
    dificil: { label: 'Difícil', min: 100, desc: 'Mínimo 100 palabras' },
  };
})();
