// Temas de práctica (Themen). Cada tema reúne el vocabulario necesario para responder bien a una pregunta.
// Sustantivos: { de, g: 'der'|'die'|'das', es, hint?, ex? }  ·  Verbos / adjetivos: { de, es, ex?, alt? }
// alt: otras formas que también se aceptan al escribir.
(function () {
  const R = {
    ung: 'Acabadas en -ung → siempre die',
    heit: 'Acabadas en -heit / -keit → siempre die',
    tat: 'Acabadas en -tät → siempre die',
    ion: 'Acabadas en -ion → siempre die',
    e: 'La mayoría de palabras en -e → die',
    in: 'Profesiones y personas femeninas en -in → die',
    hombre: 'Personas masculinas → der',
    hombreE: 'Ojo: personas masculinas en -e (der Kollege, der Kunde) → der',
    um: 'Acabadas en -um → das',
    inf: 'Verbos usados como sustantivo → das (das Wissen, das Unternehmen)',
    ma: 'Palabras de origen griego en -ma → das (das Thema, das Klima)',
    comp: (base) => `Palabra compuesta: manda la última parte (${base})`,
    ingles: 'Muchos préstamos del inglés → das (das Team, das Homeoffice)',
  };

  G.Themen = [
    {
      id: 'arbeit-studium',
      title: 'Was gefällt Ihnen an Ihrer Arbeit / Ihrem Studium besonders gut?',
      es: '¿Qué es lo que más le gusta de su trabajo / sus estudios?',
      short: 'Arbeit & Studium',
      level: 'B1',
      tip: 'Fíjate en la pregunta: «an» + dativo → an meiner Arbeit, an meinem Studium.\n' +
        '«gefallen» también va con dativo: Mir gefällt…, Ihnen gefällt…\n' +
        'Con «dass» el verbo va al final: Mir gefällt, dass die Arbeit abwechslungsreich ist.',

      nouns: [
        // Trabajo
        { de: 'Arbeit', g: 'die', es: 'el trabajo', ex: 'Meine Arbeit macht mir viel Spaß.' },
        { de: 'Beruf', g: 'der', es: 'la profesión', ex: 'Ich liebe meinen Beruf.' },
        { de: 'Stelle', g: 'die', es: 'el puesto de trabajo', hint: R.e, ex: 'Ich habe eine neue Stelle.' },
        { de: 'Arbeitsplatz', g: 'der', es: 'el lugar de trabajo', hint: R.comp('der Platz'), ex: 'Mein Arbeitsplatz ist sehr modern.' },
        { de: 'Team', g: 'das', es: 'el equipo', hint: R.ingles, ex: 'Ich arbeite gern im Team.' },
        { de: 'Kollege', g: 'der', es: 'el compañero de trabajo', hint: R.hombreE, ex: 'Mein Kollege hilft mir oft.' },
        { de: 'Kollegin', g: 'die', es: 'la compañera de trabajo', hint: R.in, ex: 'Meine Kollegin ist sehr nett.' },
        { de: 'Chef', g: 'der', es: 'el jefe', hint: R.hombre, ex: 'Mein Chef ist fair.' },
        { de: 'Chefin', g: 'die', es: 'la jefa', hint: R.in, ex: 'Meine Chefin lobt uns oft.' },
        { de: 'Kunde', g: 'der', es: 'el cliente', hint: R.hombreE, ex: 'Ich berate gern Kunden.' },
        { de: 'Kundin', g: 'die', es: 'la clienta', hint: R.in, ex: 'Die Kundin war sehr zufrieden.' },
        { de: 'Abwechslung', g: 'die', es: 'la variedad', hint: R.ung, ex: 'Mir gefällt die Abwechslung.' },
        { de: 'Verantwortung', g: 'die', es: 'la responsabilidad', hint: R.ung, ex: 'Ich trage viel Verantwortung.' },
        { de: 'Herausforderung', g: 'die', es: 'el reto', hint: R.ung, ex: 'Jedes Projekt ist eine neue Herausforderung.' },
        { de: 'Atmosphäre', g: 'die', es: 'el ambiente', hint: R.e, ex: 'Die Atmosphäre im Büro ist angenehm.' },
        { de: 'Arbeitsklima', g: 'das', es: 'el clima laboral', hint: R.comp('das Klima'), ex: 'Das Arbeitsklima ist sehr gut.' },
        { de: 'Arbeitszeit', g: 'die', es: 'el horario de trabajo', hint: R.comp('die Zeit'), ex: 'Meine Arbeitszeit ist flexibel.' },
        { de: 'Gleitzeit', g: 'die', es: 'el horario flexible', hint: R.comp('die Zeit'), ex: 'Dank der Gleitzeit kann ich später anfangen.' },
        { de: 'Gehalt', g: 'das', es: 'el sueldo', ex: 'Das Gehalt ist gut.' },
        { de: 'Weiterbildung', g: 'die', es: 'la formación continua', hint: R.ung, ex: 'Die Firma bezahlt meine Weiterbildung.' },
        { de: 'Erfahrung', g: 'die', es: 'la experiencia', hint: R.ung, ex: 'Hier sammle ich viel Erfahrung.' },
        { de: 'Aufgabe', g: 'die', es: 'la tarea', hint: R.e, ex: 'Meine Aufgaben sind sehr vielseitig.' },
        { de: 'Projekt', g: 'das', es: 'el proyecto', ex: 'Das Projekt war ein großer Erfolg.' },
        { de: 'Zusammenarbeit', g: 'die', es: 'la colaboración', hint: R.comp('die Arbeit'), ex: 'Die Zusammenarbeit im Team klappt gut.' },
        { de: 'Freiheit', g: 'die', es: 'la libertad', hint: R.heit, ex: 'Ich habe viel Freiheit bei der Arbeit.' },
        { de: 'Flexibilität', g: 'die', es: 'la flexibilidad', hint: R.tat, ex: 'Ich schätze die Flexibilität sehr.' },
        { de: 'Homeoffice', g: 'das', es: 'el teletrabajo', hint: R.ingles, ex: 'Zweimal pro Woche arbeite ich im Homeoffice.', alt: ['Home-Office', 'Home Office'] },
        { de: 'Karriere', g: 'die', es: 'la carrera profesional', hint: R.e, ex: 'Hier kann ich Karriere machen.' },
        { de: 'Möglichkeit', g: 'die', es: 'la posibilidad', hint: R.heit, ex: 'Es gibt viele Möglichkeiten zur Weiterbildung.' },
        { de: 'Erfolg', g: 'der', es: 'el éxito', ex: 'Der Erfolg motiviert mich.' },
        { de: 'Anerkennung', g: 'die', es: 'el reconocimiento', hint: R.ung, ex: 'Ich bekomme viel Anerkennung für meine Arbeit.' },
        { de: 'Entwicklung', g: 'die', es: 'el desarrollo', hint: R.ung, ex: 'Die persönliche Entwicklung ist mir wichtig.' },
        { de: 'Wissen', g: 'das', es: 'el conocimiento', hint: R.inf, ex: 'Ich kann mein Wissen anwenden.' },
        { de: 'Kontakt', g: 'der', es: 'el contacto', ex: 'Ich mag den Kontakt mit Menschen.' },
        { de: 'Unternehmen', g: 'das', es: 'la empresa', hint: R.inf, ex: 'Das Unternehmen ist international.' },
        { de: 'Firma', g: 'die', es: 'la empresa, la compañía', ex: 'Die Firma ist klein, aber modern.' },
        { de: 'Abteilung', g: 'die', es: 'el departamento', hint: R.ung, ex: 'Ich arbeite in der Marketingabteilung.' },
        { de: 'Büro', g: 'das', es: 'la oficina', ex: 'Unser Büro ist hell und modern.' },
        { de: 'Feierabend', g: 'der', es: 'el fin de la jornada', ex: 'Nach dem Feierabend treffe ich oft Kollegen.' },
        { de: 'Urlaub', g: 'der', es: 'las vacaciones', ex: 'Ich habe 30 Tage Urlaub im Jahr.' },
        { de: 'Pause', g: 'die', es: 'el descanso', hint: R.e, ex: 'In der Pause essen wir zusammen.' },
        { de: 'Ziel', g: 'das', es: 'el objetivo', ex: 'Wir haben ein gemeinsames Ziel.' },
        { de: 'Spaß', g: 'der', es: 'la diversión', ex: 'Die Arbeit macht mir großen Spaß.' },
        { de: 'Motivation', g: 'die', es: 'la motivación', hint: R.ion, ex: 'Meine Motivation ist sehr hoch.' },
        { de: 'Sicherheit', g: 'die', es: 'la seguridad', hint: R.heit, ex: 'Die Stelle bietet mir Sicherheit.' },
        { de: 'Lösung', g: 'die', es: 'la solución', hint: R.ung, ex: 'Ich finde gern Lösungen für Probleme.' },
        // Estudios
        { de: 'Studium', g: 'das', es: 'los estudios (universitarios)', hint: R.um, ex: 'Mein Studium ist sehr interessant.' },
        { de: 'Universität', g: 'die', es: 'la universidad', hint: R.tat, ex: 'Die Universität hat einen schönen Campus.' },
        { de: 'Studiengang', g: 'der', es: 'la carrera universitaria', hint: R.comp('der Gang'), ex: 'Mein Studiengang ist sehr praxisnah.' },
        { de: 'Vorlesung', g: 'die', es: 'la clase magistral', hint: R.ung, ex: 'Die Vorlesungen sind spannend.' },
        { de: 'Seminar', g: 'das', es: 'el seminario', ex: 'Im Seminar diskutieren wir viel.' },
        { de: 'Professor', g: 'der', es: 'el profesor (universidad)', hint: R.hombre, ex: 'Der Professor erklärt alles sehr gut.' },
        { de: 'Professorin', g: 'die', es: 'la profesora (universidad)', hint: R.in, ex: 'Die Professorin ist sehr hilfsbereit.' },
        { de: 'Kommilitone', g: 'der', es: 'el compañero de estudios', hint: R.hombreE, ex: 'Mit meinen Kommilitonen lerne ich zusammen.' },
        { de: 'Kommilitonin', g: 'die', es: 'la compañera de estudios', hint: R.in, ex: 'Meine Kommilitonin hilft mir oft.' },
        { de: 'Fach', g: 'das', es: 'la asignatura', ex: 'Mein Lieblingsfach ist Psychologie.' },
        { de: 'Prüfung', g: 'die', es: 'el examen', hint: R.ung, ex: 'Die Prüfungen sind schwer, aber fair.' },
        { de: 'Semester', g: 'das', es: 'el semestre', ex: 'Ich bin im dritten Semester.' },
        { de: 'Stundenplan', g: 'der', es: 'el horario de clases', hint: R.comp('der Plan'), ex: 'Mein Stundenplan ist ziemlich flexibel.' },
        { de: 'Bibliothek', g: 'die', es: 'la biblioteca', ex: 'Ich lerne gern in der Bibliothek.' },
        { de: 'Praktikum', g: 'das', es: 'las prácticas', hint: R.um, ex: 'Im Praktikum sammle ich viel Erfahrung.' },
        { de: 'Thema', g: 'das', es: 'el tema', hint: R.ma, ex: 'Die Themen im Studium sind sehr aktuell.' },
        { de: 'Forschung', g: 'die', es: 'la investigación', hint: R.ung, ex: 'Mich interessiert vor allem die Forschung.' },
        { de: 'Abschluss', g: 'der', es: 'el título, la graduación', ex: 'Mit diesem Abschluss finde ich leicht eine Stelle.' },
      ],

      verbs: [
        { de: 'gefallen', es: 'gustar', ex: 'Mir gefällt die Atmosphäre im Team.' },
        { de: 'Spaß machen', es: 'divertir, ser divertido', ex: 'Die Arbeit macht mir Spaß.' },
        { de: 'mögen', es: 'gustar, apreciar', ex: 'Ich mag meine Kollegen.' },
        { de: 'schätzen', es: 'valorar, apreciar', ex: 'Ich schätze die Flexibilität.' },
        { de: 'sich interessieren für', es: 'interesarse por', ex: 'Ich interessiere mich für Technik.' },
        { de: 'sich freuen auf', es: 'tener ganas de', ex: 'Ich freue mich auf neue Projekte.' },
        { de: 'zusammenarbeiten', es: 'colaborar', ex: 'Wir arbeiten eng zusammen.' },
        { de: 'sich weiterbilden', es: 'seguir formándose', ex: 'Ich kann mich ständig weiterbilden.' },
        { de: 'Erfahrungen sammeln', es: 'adquirir experiencia', ex: 'Im Praktikum sammle ich Erfahrungen.' },
        { de: 'Verantwortung übernehmen', es: 'asumir responsabilidad', ex: 'Ich übernehme gern Verantwortung.' },
        { de: 'lernen', es: 'aprender', ex: 'Ich lerne jeden Tag etwas Neues.' },
        { de: 'verdienen', es: 'ganar (dinero)', ex: 'Ich verdiene ziemlich gut.' },
        { de: 'entscheiden', es: 'decidir', ex: 'Ich kann vieles selbst entscheiden.' },
        { de: 'organisieren', es: 'organizar', ex: 'Ich organisiere meine Zeit selbst.' },
        { de: 'kennenlernen', es: 'conocer (a alguien)', ex: 'Ich lerne viele interessante Menschen kennen.', alt: ['kennen lernen'] },
        { de: 'helfen', es: 'ayudar', ex: 'Ich helfe gern anderen Menschen.' },
        { de: 'anwenden', es: 'aplicar', ex: 'Im Beruf kann ich mein Wissen anwenden.' },
      ],

      adjs: [
        { de: 'abwechslungsreich', es: 'variado', ex: 'Meine Arbeit ist sehr abwechslungsreich.' },
        { de: 'interessant', es: 'interesante', ex: 'Die Seminare sind interessant.' },
        { de: 'spannend', es: 'apasionante', ex: 'Das Projekt ist wirklich spannend.' },
        { de: 'kreativ', es: 'creativo', ex: 'Ich kann kreativ arbeiten.' },
        { de: 'flexibel', es: 'flexible', ex: 'Die Arbeitszeiten sind flexibel.' },
        { de: 'selbstständig', es: 'autónomo, independiente', ex: 'Ich arbeite sehr selbstständig.', alt: ['selbständig'] },
        { de: 'hilfsbereit', es: 'servicial, dispuesto a ayudar', ex: 'Meine Kollegen sind sehr hilfsbereit.' },
        { de: 'nett', es: 'simpático, amable', ex: 'Mein Chef ist sehr nett.' },
        { de: 'angenehm', es: 'agradable', ex: 'Das Arbeitsklima ist angenehm.' },
        { de: 'sinnvoll', es: 'útil, con sentido', ex: 'Ich finde meine Arbeit sinnvoll.' },
        { de: 'vielseitig', es: 'versátil, polifacético', ex: 'Die Aufgaben sind vielseitig.' },
        { de: 'praxisnah', es: 'práctico, orientado a la práctica', ex: 'Das Studium ist sehr praxisnah.' },
        { de: 'international', es: 'internacional', ex: 'Ich arbeite in einem internationalen Team.' },
        { de: 'motiviert', es: 'motivado', ex: 'Das Team ist sehr motiviert.' },
        { de: 'zufrieden', es: 'satisfecho', ex: 'Ich bin mit meiner Arbeit sehr zufrieden.' },
        { de: 'anstrengend', es: 'agotador', ex: 'Manchmal ist die Arbeit anstrengend.' },
        { de: 'stressig', es: 'estresante', ex: 'Vor den Prüfungen ist es oft stressig.' },
      ],

      phrases: [
        { de: 'Mir gefällt besonders gut, dass …', es: 'Lo que más me gusta es que… (verbo al final)' },
        { de: 'An meiner Arbeit / meinem Studium gefällt mir …', es: 'De mi trabajo / mis estudios me gusta…' },
        { de: 'Besonders gut finde ich …', es: 'Me parece especialmente bien…' },
        { de: 'Am meisten Spaß macht mir …', es: 'Lo que más me divierte es…' },
        { de: 'Ich schätze sehr, dass …', es: 'Valoro mucho que…' },
        { de: 'Ein großer Vorteil ist, dass …', es: 'Una gran ventaja es que…' },
        { de: 'Außerdem … / Dazu kommt, dass …', es: 'Además… / A eso se suma que…' },
        { de: 'Zum Beispiel …', es: 'Por ejemplo…' },
        { de: 'Mir ist wichtig, dass …', es: 'Para mí es importante que…' },
        { de: 'Nicht so gut gefällt mir, dass …', es: 'No me gusta tanto que…' },
        { de: 'Insgesamt bin ich sehr zufrieden.', es: 'En general estoy muy satisfecho/a.' },
      ],

      answers: [
        {
          label: 'Beispiel: Arbeit',
          text: 'An meiner Arbeit gefällt mir besonders gut, dass sie so abwechslungsreich ist. Jeden Tag habe ich neue Aufgaben und Herausforderungen. ' +
            'Außerdem schätze ich das Arbeitsklima sehr: Meine Kollegen sind nett und hilfsbereit, und die Zusammenarbeit im Team macht mir viel Spaß. ' +
            'Ein großer Vorteil ist auch die Gleitzeit, denn so kann ich meine Arbeitszeit flexibel planen. ' +
            'Nicht so gut gefällt mir, dass es manchmal stressig ist. Aber insgesamt bin ich sehr zufrieden.',
        },
        {
          label: 'Beispiel: Studium',
          text: 'An meinem Studium gefällt mir besonders gut, dass die Vorlesungen und Seminare so interessant sind. ' +
            'Die Professoren erklären alles verständlich und sind sehr hilfsbereit. ' +
            'Am meisten Spaß macht mir das Praktikum, weil ich dort mein Wissen anwenden und Erfahrungen sammeln kann. ' +
            'Ich schätze auch, dass ich meinen Stundenplan ziemlich flexibel organisieren kann. ' +
            'Vor den Prüfungen ist es natürlich anstrengend, aber insgesamt bin ich sehr zufrieden.',
        },
      ],
    },
  ];
})();
