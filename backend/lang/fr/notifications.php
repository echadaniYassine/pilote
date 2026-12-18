<?php

return [
    'greeting' => 'Bonjour :name,',
    'salutation' => 'L’équipe :school',
    'open' => 'Ouvrir Pilote',
    'demo' => 'Application de démonstration : ce message provient de données de démonstration inventées.',
    'exam_types' => ['theory' => 'théorique', 'practical' => 'pratique'],

    'exam_reminder' => [
        'title' => 'Examen dans 3 jours',
        'body' => 'Votre examen :type a lieu le :date. Bonne chance !',
    ],
    'balance_reminder' => [
        'title' => 'Reste à payer',
        'body' => 'Il vous reste :amount MAD à payer.',
    ],
    'lesson_approved' => [
        'title' => 'Leçon acceptée',
        'body' => 'Votre leçon du :date à :time est acceptée.',
    ],
    'lesson_refused' => [
        'title' => 'Demande de leçon refusée',
        'body' => 'Votre demande de leçon du :date à :time a été refusée. Motif : :reason',
    ],
    'payment_verified' => [
        'title' => 'Paiement validé',
        'body' => 'Votre paiement de :amount MAD a été validé.',
    ],
    'payment_rejected' => [
        'title' => 'Paiement refusé',
        'body' => 'Votre paiement de :amount MAD a été refusé. Motif : :reason',
    ],
    'document_rejected' => [
        'title' => 'Document refusé',
        'body' => 'Votre document « :document » a été refusé. Motif : :reason',
    ],
    'documents_missing' => [
        'title' => 'Documents manquants',
        'body' => 'Votre dossier n’est pas complet. Il manque : :documents.',
    ],
    'ticket_answered' => [
        'title' => 'Réponse du support',
        'body' => 'Votre demande « :subject » a reçu une réponse.',
    ],
    'reset_password' => [
        'subject' => 'Réinitialisez votre mot de passe',
        'line' => 'Vous recevez cet e-mail car une demande de réinitialisation du mot de passe a été faite pour votre compte.',
        'action' => 'Réinitialiser le mot de passe',
        'expire' => 'Ce lien expire dans :count minutes.',
        'ignore' => 'Si vous n’avez pas fait cette demande, vous pouvez ignorer cet e-mail.',
    ],
];
