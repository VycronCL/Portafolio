const SUPABASE_URL = "https://qgcwimaqpimtieqmcdks.supabase.co";

// IMPORTANTE:
// Reemplaza solamente el texto de abajo por tu
// Publishable key de Supabase.
const SUPABASE_KEY = "sb_publishable_NPAIy8HxlBDvLpBNpMV0rg_KQZn_71C";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// =====================================
// IDENTIFICAR AL VISITANTE
// =====================================

// Creamos un identificador único para este navegador.
// Se guarda en localStorage para que el usuario
// conserve su voto aunque cierre y vuelva a abrir la página.

let voterId = localStorage.getItem("vycron_voter_id");

if (!voterId) {
    voterId = crypto.randomUUID();
    localStorage.setItem("vycron_voter_id", voterId);
}


// =====================================
// CARGAR VOTOS
// =====================================

async function loadVotes() {

    const projects = document.querySelectorAll(".project-card[data-project-id]");

    for (const project of projects) {

        const projectId = project.dataset.projectId;

        try {

            // Obtener todos los votos del proyecto
            const { data: votes, error } = await supabaseClient
                .from("votes")
                .select("vote_type, voter_id")
                .eq("project_id", projectId);

            if (error) {
                console.error("Error cargando votos:", error);
                continue;
            }

            const likes = votes.filter(
                vote => vote.vote_type === "like"
            ).length;

            const dislikes = votes.filter(
                vote => vote.vote_type === "dislike"
            ).length;

            // Mostrar cantidades
            project.querySelector(".like-count").textContent = likes;
            project.querySelector(".dislike-count").textContent = dislikes;

            // Buscar si este usuario ya votó
            const myVote = votes.find(
                vote => vote.voter_id === voterId
            );

            if (myVote) {

                const selectedButton = project.querySelector(
                    `[data-vote="${myVote.vote_type}"]`
                );

                if (selectedButton) {
                    selectedButton.classList.add("active");
                }
            }

        } catch (error) {

            console.error("Error:", error);

        }
    }
}


// =====================================
// VOTAR
// =====================================

async function vote(project, voteType) {

    const projectId = project.dataset.projectId;

    const buttons = project.querySelectorAll(".vote-btn");

    // Desactivar botones mientras se guarda
    buttons.forEach(button => {
        button.classList.add("loading");
    });

    try {

        // Buscar si el usuario ya tiene un voto
        const { data: existingVote, error: searchError } =
            await supabaseClient
                .from("votes")
                .select("id, vote_type")
                .eq("project_id", projectId)
                .eq("voter_id", voterId)
                .maybeSingle();

        if (searchError) {
            throw searchError;
        }


        // =====================================
        // SI YA VOTÓ LO MISMO
        // =====================================

        if (existingVote && existingVote.vote_type === voteType) {

            // No hacemos nada.
            // Así no puede aumentar el contador
            // pulsando varias veces.

            buttons.forEach(button => {
                button.classList.remove("loading");
            });

            return;
        }


        // =====================================
        // SI YA HABÍA VOTADO OTRA COSA
        // =====================================

        if (existingVote) {

            const { error: updateError } = await supabaseClient
                .from("votes")
                .update({
                    vote_type: voteType
                })
                .eq("id", existingVote.id);

            if (updateError) {
                throw updateError;
            }

        }

        // =====================================
        // SI TODAVÍA NO HABÍA VOTADO
        // =====================================

        else {

            const { error: insertError } = await supabaseClient
                .from("votes")
                .insert({
                    project_id: projectId,
                    vote_type: voteType,
                    voter_id: voterId
                });

            if (insertError) {
                throw insertError;
            }
        }


        // Actualizar los números
        await loadVotes();

    } catch (error) {

        console.error("Error guardando voto:", error);

        alert("No se pudo guardar tu voto. Inténtalo nuevamente.");

    } finally {

        buttons.forEach(button => {
            button.classList.remove("loading");
        });
    }
}


// =====================================
// BOTONES
// =====================================

document.addEventListener("click", function(event) {

    const button = event.target.closest(".vote-btn");

    if (!button) {
        return;
    }

    const project = button.closest(".project-card");

    if (!project) {
        return;
    }

    const voteType = button.dataset.vote;

    vote(project, voteType);
});


// =====================================
// INICIAR
// =====================================

document.addEventListener("DOMContentLoaded", function() {

    loadVotes();

});
