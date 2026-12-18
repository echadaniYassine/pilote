<?php

return [
    'errors' => [
        'unauthenticated' => 'Vous n’êtes pas connecté.',
        'forbidden' => 'Vous n’avez pas le droit de faire cette action.',
        'not_found' => 'Introuvable.',
        'throttled' => 'Trop de tentatives. Réessayez dans une minute.',
        'http' => 'La requête a échoué (:status).',
        'csrf' => 'Votre session a expiré. Veuillez recharger la page.',
        'server' => 'Une erreur est survenue sur le serveur.',
    ],
    'auth' => [
        'logged_out' => 'Vous êtes déconnecté.',
        'password_changed' => 'Votre mot de passe a été modifié.',
        'reset_link_sent' => 'Si un compte existe pour cette adresse, un lien de réinitialisation a été envoyé.',
        'password_reset' => 'Votre mot de passe a été réinitialisé. Vous pouvez vous connecter.',
    ],
    'users' => [
        'cannot_delete_self' => 'Vous ne pouvez pas supprimer votre propre compte.',
        'cannot_demote_self' => 'Vous ne pouvez pas retirer le rôle administrateur de votre propre compte.',
        'student_role_fixed' => 'Le rôle d’un compte élève ne peut pas être modifié.',
    ],
    'students' => [
        'not_a_student' => 'Ce compte n’a pas de dossier élève.',
        'instructor_invalid' => 'L’utilisateur choisi n’est pas un moniteur.',
    ],
    'documents' => [
        'types' => [
            'id_card' => 'Carte d’identité (CIN)',
            'medical_certificate' => 'Certificat médical',
            'photos' => 'Photos d’identité',
            'proof_of_address' => 'Justificatif de domicile',
        ],
        'type_not_required' => 'Ce type de document ne fait pas partie de la liste demandée.',
        'only_pending' => 'Seuls les documents en attente peuvent être vérifiés.',
        'file_missing' => 'Le fichier est introuvable sur le serveur.',
    ],
    'payments' => [
        'remaining_balance' => 'Reste à payer : :amount MAD',
        'only_pending' => 'Seuls les paiements en attente peuvent être vérifiés.',
        'only_valid_printable' => 'Seuls les paiements validés ont un reçu imprimable.',
        'no_receipt' => 'Ce paiement n’a pas de justificatif.',
    ],
    'lessons' => [
        'slot_unavailable' => 'Ce créneau n’est pas disponible.',
        'outside_opening_hours' => 'Cet horaire est en dehors des heures d’ouverture.',
        'in_past' => 'Vous ne pouvez pas réserver un horaire passé.',
        'double_booking' => 'Double réservation : ce créneau est déjà pris.',
        'conflicts' => [
            'instructor' => 'Le moniteur a déjà une leçon à cet horaire.',
            'vehicle' => 'Le véhicule est déjà réservé à cet horaire.',
            'student' => 'L’élève a déjà une leçon à cet horaire.',
        ],
        'only_requested' => 'Seules les demandes de leçon peuvent être acceptées ou refusées.',
        'only_approved' => 'Seules les leçons acceptées peuvent être terminées.',
        'not_cancellable' => 'Cette leçon ne peut pas être annulée.',
        'vehicle_required' => 'Un véhicule est obligatoire pour une leçon de conduite.',
        'vehicle_unavailable' => 'Ce véhicule n’est pas en service.',
        'not_instructor' => 'L’utilisateur choisi n’est pas un moniteur.',
    ],
    'permissions' => [
        'locked' => 'La permission :permission ne peut pas être retirée au rôle administrateur.',
    ],
    'certificate' => [
        'not_eligible' => 'L’élève n’est pas encore éligible à l’attestation.',
    ],
    'tickets' => [
        'closed' => 'Ce ticket est fermé.',
    ],
    'vehicles' => [
        'in_use' => 'Ce véhicule a des leçons à venir. Mettez-le plutôt en maintenance ou hors service.',
    ],
];
