document.addEventListener("DOMContentLoaded", () => {
    console.log("Aplicação Lake House Boats carregada com sucesso.");

    const ANO_MINIMO = 2026;
    const ANO_MAXIMO = 9999;
    const SUPABASE_URL = "https://rzfpducuwjsddwmgjrag.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_AFO7iTDj_-tRQLTxSdTLEg_P5-WJOFH";

    const supabaseClient = (window.supabase && SUPABASE_URL.startsWith("http"))
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
        : null;

    // Menu mobile (< 768px)
    const navPrincipal = document.querySelector('header nav[aria-label="Principal"]');
    const listaNav = navPrincipal ? navPrincipal.querySelector("ul") : null;

    if (navPrincipal && listaNav) {
        if (!listaNav.id) {
            listaNav.id = "menu-principal";
        }

        const botaoMenu = document.createElement("button");
        botaoMenu.type = "button";
        botaoMenu.className = "menu-toggle";
        botaoMenu.setAttribute("aria-expanded", "false");
        botaoMenu.setAttribute("aria-controls", listaNav.id);
        botaoMenu.textContent = "Menu";

        navPrincipal.insertBefore(botaoMenu, listaNav);

        botaoMenu.addEventListener("click", () => {
            const estaAberto = botaoMenu.getAttribute("aria-expanded") === "true";
            botaoMenu.setAttribute("aria-expanded", String(!estaAberto));
            listaNav.classList.toggle("is-open", !estaAberto);
        });
    }

    // Carregar barcos a partir de data/barcos.json
    const listaBarcos = document.getElementById("lista-barcos");

    if (listaBarcos) {
        fetch("data/barcos.json")
            .then((resposta) => {
                if (!resposta.ok) {
                    throw new Error("Não foi possível carregar data/barcos.json");
                }
                return resposta.json();
            })
            .then((barcos) => {
                listaBarcos.innerHTML = "";

                barcos.forEach((barco) => {
                    const article = document.createElement("article");
                    article.className = "card-barco";

                    const divImagem = document.createElement("div");
                    divImagem.className = "card-imagem";

                    const img = document.createElement("img");
                    img.src = barco.imagem;
                    img.alt = barco.nome;

                    divImagem.appendChild(img);

                    const divConteudo = document.createElement("div");
                    divConteudo.className = "card-conteudo";

                    const titulo = document.createElement("h3");
                    titulo.textContent = barco.nome;

                    const specs = document.createElement("p");
                    specs.textContent = `Lotação: ${barco.lotacao} pessoas | Comprimento: ${barco.comprimento}`;

                    const descricao = document.createElement("p");
                    descricao.className = "descricao";
                    descricao.textContent = barco.descricao;

                    const preco = document.createElement("span");
                    preco.className = "preco";
                    preco.textContent = `${barco.precoNoite}€ / noite`;

                    const linkReserva = document.createElement("a");
                    linkReserva.href = `reservas.html?barco=${encodeURIComponent(barco.id)}`;
                    linkReserva.className = "btn-card";
                    linkReserva.textContent = "Reservar";

                    divConteudo.append(titulo, specs, descricao, preco, linkReserva);
                    article.append(divImagem, divConteudo);
                    listaBarcos.appendChild(article);
                });
            })
            .catch((erro) => {
                console.error(erro);
                listaBarcos.innerHTML = "<p>Não foi possível carregar os barcos neste momento.</p>";
            });
    }

    // Validação de datas (ano mínimo 2026) e hóspedes (máximo 10)
    const formReserva = document.querySelector(".form-reserva");
    const camposData = document.querySelectorAll('input[type="date"]');

    camposData.forEach((input) => {
        input.setAttribute("min", `${ANO_MINIMO}-01-01`);
        input.setAttribute("max", `${ANO_MAXIMO}-12-31`);

        const validarAno = () => {
            if (!input.value) {
                input.setCustomValidity("");
                return;
            }

            const ano = Number(input.value.split("-")[0]);
            if (!Number.isInteger(ano) || ano < ANO_MINIMO || ano > ANO_MAXIMO) {
                input.setCustomValidity(`Introduza um ano válido de 4 dígitos (a partir de ${ANO_MINIMO}).`);
            } else {
                input.setCustomValidity("");
            }
        };

        input.addEventListener("input", validarAno);
        input.addEventListener("change", validarAno);
        input.addEventListener("blur", validarAno);
    });

    const checkin = document.getElementById("checkin");
    const checkout = document.getElementById("checkout");

    if (checkin && checkout) {
        const sincronizarDatas = () => {
            const minPadrao = `${ANO_MINIMO}-01-01`;

            if (checkin.value) {
                checkout.disabled = false;

                const anoCheckin = Number(checkin.value.split("-")[0]);
                const dataMinimaCheckout =
                    anoCheckin >= ANO_MINIMO && checkin.value > minPadrao
                        ? checkin.value
                        : minPadrao;

                checkout.min = dataMinimaCheckout;

                if (checkout.value && checkout.value < dataMinimaCheckout) {
                    checkout.value = dataMinimaCheckout;
                }
            } else {
                checkout.value = "";
                checkout.min = minPadrao;
                checkout.disabled = true;
            }
        };

        sincronizarDatas();
        checkin.addEventListener("input", sincronizarDatas);
        checkin.addEventListener("change", sincronizarDatas);
        checkin.addEventListener("blur", sincronizarDatas);
    }

    const hospedes = document.getElementById("hospedes");

    if (hospedes) {
        const limitarHospedes = () => {
            if (hospedes.value === "") return;

            let valor = Math.trunc(Number(hospedes.value));
            if (valor > 10) {
                valor = 10;
            }
            hospedes.value = String(valor);
        };

        hospedes.addEventListener("input", limitarHospedes);
        hospedes.addEventListener("change", limitarHospedes);
    }

    if (formReserva) {
        formReserva.addEventListener("submit", (event) => {
            if (formReserva.querySelector("#contacto-mensagem")) {
                return;
            }
            let valido = true;

            camposData.forEach((input) => {
                if (!input.value) {
                    input.setCustomValidity(`Preencha uma data válida com ano a partir de ${ANO_MINIMO}.`);
                    valido = false;
                } else {
                    const ano = Number(input.value.split("-")[0]);
                    if (!Number.isInteger(ano) || ano < ANO_MINIMO || ano > ANO_MAXIMO) {
                        input.setCustomValidity(`Introduza um ano válido de 4 dígitos (a partir de ${ANO_MINIMO}).`);
                        valido = false;
                    } else {
                        input.setCustomValidity("");
                    }
                }
            });

            if (hospedes && hospedes.value !== "") {
                const numHospedes = Number(hospedes.value);
                if (numHospedes < 1 || numHospedes > 10) {
                    hospedes.setCustomValidity("O número de hóspedes deve estar entre 1 e 10.");
                    valido = false;
                } else {
                    hospedes.setCustomValidity("");
                }
            }

            if (!valido || !formReserva.checkValidity()) {
                event.preventDefault();
                formReserva.reportValidity();
                return;
            }

            event.preventDefault();

            const selectBarco = document.getElementById("barco");
            const nomeReserva = document.getElementById("nome");
            const telefoneReserva = document.getElementById("telefone");

            const dadosReserva = {
                nome: nomeReserva ? nomeReserva.value.trim() : "",
                telefone: telefoneReserva ? telefoneReserva.value.trim() : "",
                barco: (selectBarco && selectBarco.value)
                    ? selectBarco.value
                    : (new URLSearchParams(window.location.search).get("barco") || ""),
                checkin: checkin ? checkin.value : "",
                checkout: checkout ? checkout.value : "",
                hospedes: hospedes ? hospedes.value : ""
            };
            sessionStorage.setItem("reservaPendente", JSON.stringify(dadosReserva));

            window.location.href = "login.html";
        });
    }

    const formLogin = document.querySelector(".form-login");

    async function guardarReservaPendente() {
        const reservaPendenteRaw = sessionStorage.getItem("reservaPendente");
        if (!reservaPendenteRaw || !supabaseClient) return false;

        try {
            const dados = JSON.parse(reservaPendenteRaw);
            const { data: userData, error: userError } = await supabaseClient.auth.getUser();

            if (userError || !userData?.user) return false;

            const { error } = await supabaseClient
                .from("reservas")
                .insert({
                    user_id: userData.user.id,
                    barco: dados.barco || null,
                    data_inicio: dados.checkin || null,
                    data_fim: dados.checkout || null,
                    hospedes: dados.hospedes ? Number(dados.hospedes) : null,
                    observacoes: `Cliente: ${dados.nome || ""} | Tel: ${dados.telefone || ""}`.trim()
                });

            if (error) {
                alert(`Erro ao guardar reserva: ${error.message}`);
                return false;
            }

            sessionStorage.removeItem("reservaPendente");
            return true;
        } catch {
            sessionStorage.removeItem("reservaPendente");
            return false;
        }
    }

    if (formLogin) {
        formLogin.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!formLogin.checkValidity()) {
                formLogin.reportValidity();
                return;
            }

            if (!supabaseClient) {
                alert("Configuração do Supabase em falta.");
                return;
            }

            const email = document.getElementById("email-login")?.value.trim() || "";
            const password = document.getElementById("password-login")?.value || "";

            const { error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                alert(`Erro ao iniciar sessão: ${error.message}`);
                return;
            }

            const reservaGuardada = await guardarReservaPendente();
            alert(
                reservaGuardada
                    ? "Sessão iniciada e reserva guardada com sucesso!"
                    : "Sessão iniciada com sucesso."
            );
            window.location.href = "index.html";
        });
    }

    const btnCriarConta = document.getElementById("btn-criar-conta");
    const menuCriarConta = document.getElementById("menu-criar-conta");
    const btnVoltarLogin = document.getElementById("btn-voltar-login");
    const formRegisto = document.getElementById("form-registo");

    if (btnCriarConta && menuCriarConta) {
        btnCriarConta.addEventListener("click", () => {
            menuCriarConta.hidden = false;
            const nomeInput = document.getElementById("nome-registo");
            if (nomeInput) {
                nomeInput.focus();
            }
        });
    }

    if (btnVoltarLogin && menuCriarConta) {
        btnVoltarLogin.addEventListener("click", () => {
            menuCriarConta.hidden = true;
            btnCriarConta.focus();
        });
    }

    if (formRegisto) {
        formRegisto.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!formRegisto.checkValidity()) {
                formRegisto.reportValidity();
                return;
            }

            if (!supabaseClient) {
                alert("Configuração do Supabase em falta.");
                return;
            }

            const nome = document.getElementById("nome-registo")?.value.trim() || "";
            const email = document.getElementById("email-registo")?.value.trim() || "";
            const password = document.getElementById("password-registo")?.value || "";

            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: { nome_completo: nome }
                }
            });

            if (error) {
                alert(`Erro ao criar conta: ${error.message}`);
                return;
            }

            if (data.session) {
                const reservaGuardada = await guardarReservaPendente();
                alert(
                    reservaGuardada
                        ? "Conta criada, sessão iniciada e reserva guardada com sucesso!"
                        : "Conta criada e sessão iniciada com sucesso."
                );
                window.location.href = "index.html";
            } else {
                alert("Conta criada. Confirme o seu e-mail antes de iniciar sessão.");
            }
        });
    }

    const formContacto = document.getElementById("contacto-mensagem")?.closest("form");

    if (formContacto) {
        formContacto.addEventListener("submit", async (event) => {
            event.preventDefault();
            event.stopImmediatePropagation();

            if (!formContacto.checkValidity()) {
                formContacto.reportValidity();
                return;
            }

            if (!supabaseClient) {
                alert("Configuração do Supabase em falta.");
                return;
            }

            const nome = document.getElementById("contacto-nome")?.value.trim() || "";
            const email = document.getElementById("contacto-email")?.value.trim() || "";
            const assunto = document.getElementById("contacto-assunto")?.value.trim() || "";
            const mensagem = document.getElementById("contacto-mensagem")?.value.trim() || "";

            let userId = null;
            try {
                const { data: userData } = await supabaseClient.auth.getUser();
                userId = userData?.user?.id || null;
            } catch {
                userId = null;
            }

            const { error } = await supabaseClient
                .from("contactos")
                .insert({
                    nome,
                    email,
                    assunto,
                    mensagem,
                    user_id: userId
                });

            if (error) {
                alert(`Erro ao enviar mensagem: ${error.message}`);
                return;
            }

            formContacto.reset();
            alert("Mensagem enviada e guardada com sucesso!");
        });
    }
});