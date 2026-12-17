document.addEventListener("DOMContentLoaded", () => {
    console.log("Aplicação Lake House Boats carregada com sucesso.");

    const SUPABASE_URL = "https://rzfpducuwjsddwmgjrag.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_AFO7iTDj_-tRQLTxSdTLEg_P5-WJOFH";

    const supabaseClient = (window.supabase && SUPABASE_URL.startsWith("http"))
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
        : null;

    // Lê os barcos da base de dados (tabela barcos). Se não for possível, usa o ficheiro data/barcos.json
    async function obterBarcos() {
        if (supabaseClient) {
            const { data, error } = await supabaseClient
                .from("barcos")
                .select("*")
                .order("preco_noite", { ascending: true });

            if (!error) {
                // Na base de dados o preço chama-se preco_noite; no resto do código usamos precoNoite
                return data.map((barco) => ({ ...barco, precoNoite: barco.preco_noite }));
            }
            console.error(error);
        }

        const resposta = await fetch("data/barcos.json");
        return resposta.json();
    }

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
        obterBarcos()
            .then((barcos) => {
                listaBarcos.innerHTML = "";

                barcos.forEach((barco) => {
                    const article = document.createElement("article");
                    article.className = "card-barco";
                    // Dados usados pelos filtros (barcos.html)
                    article.dataset.nome = barco.nome.toLowerCase();
                    article.dataset.preco = barco.precoNoite;
                    article.dataset.lotacao = barco.lotacao;
                    const divImagem = document.createElement("div");
                    divImagem.className = "card-imagem";

                    const img = document.createElement("img");
                    img.src = barco.imagem;
                    img.alt = barco.nome;
                    img.width = 400;
                    img.height = 300;
                    img.loading = "lazy";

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

    // ===== Filtros do catálogo (barcos.html) =====
    const formFiltros = document.getElementById("filtros");

    if (formFiltros && listaBarcos) {
        const filtroNome = document.getElementById("filtro-nome");
        const filtroPreco = document.getElementById("filtro-preco");
        const filtroPessoas = document.getElementById("filtro-pessoas");
        const resultadoFiltros = document.getElementById("resultado-filtros");

        function aplicarFiltros() {
            const texto = filtroNome.value.trim().toLowerCase();
            const precoMaximo = Number(filtroPreco.value); // 0 = qualquer preço
            const pessoas = Number(filtroPessoas.value);   // 0 = sem filtro
            const cartoes = listaBarcos.querySelectorAll(".card-barco");
            let visiveis = 0;

            cartoes.forEach((cartao) => {
                const passaNome = cartao.dataset.nome.includes(texto);
                const passaPreco = !precoMaximo || Number(cartao.dataset.preco) <= precoMaximo;
                const passaPessoas = !pessoas || Number(cartao.dataset.lotacao) >= pessoas;

                cartao.hidden = !(passaNome && passaPreco && passaPessoas);
                if (!cartao.hidden) {
                    visiveis++;
                }
            });

            resultadoFiltros.textContent = visiveis === 0
                ? "Nenhum barco corresponde aos filtros escolhidos."
                : `${visiveis} barco(s) encontrado(s).`;
        }

        formFiltros.addEventListener("input", aplicarFiltros);
        formFiltros.addEventListener("reset", () => setTimeout(aplicarFiltros));
        formFiltros.addEventListener("submit", (event) => event.preventDefault());
    }

    // ===== Formulário de reserva =====
    const formReserva = document.querySelector(".form-reserva");
    const selectBarco = document.getElementById("barco");
    const checkin = document.getElementById("checkin");
    const checkout = document.getElementById("checkout");
    const hospedes = document.getElementById("hospedes");
    const infoLotacao = document.getElementById("info-lotacao");
    const resumoPreco = document.getElementById("resumo-preco");

    let listaDeBarcos = [];
    let precoTotal = 0;

    // Data no formato "AAAA-MM-DD", usado pelos campos type="date"
    function formatarData(data) {
        const mes = String(data.getMonth() + 1).padStart(2, "0");
        const dia = String(data.getDate()).padStart(2, "0");
        return `${data.getFullYear()}-${mes}-${dia}`;
    }

    // Soma dias a uma data "AAAA-MM-DD"
    function somarDias(textoData, dias) {
        const data = new Date(`${textoData}T00:00:00`);
        data.setDate(data.getDate() + dias);
        return formatarData(data);
    }

    // Barco escolhido no <select>
    function barcoEscolhido() {
        return listaDeBarcos.find((barco) => barco.id === selectBarco.value);
    }

    // Check-in a partir de hoje; check-out no mínimo no dia seguinte
    function atualizarDatas() {
        checkin.min = formatarData(new Date());

        if (checkin.value) {
            checkout.disabled = false;
            checkout.min = somarDias(checkin.value, 1);
            if (checkout.value && checkout.value < checkout.min) {
                checkout.value = checkout.min;
            }
        } else {
            checkout.value = "";
            checkout.disabled = true;
        }
    }

    // Máximo de hóspedes = lotação do barco
    function atualizarHospedes() {
        const barco = barcoEscolhido();
        if (!barco) return;

        hospedes.max = barco.lotacao;
        infoLotacao.textContent = `O ${barco.nome} leva no máximo ${barco.lotacao} pessoas.`;
    }

    // Preço total = noites x preço por noite
    function atualizarPreco() {
        const barco = barcoEscolhido();

        if (!barco || !checkin.value || !checkout.value) {
            precoTotal = 0;
            resumoPreco.textContent = "Escolha o barco e as datas para ver o preço total.";
            return;
        }

        const umDia = 24 * 60 * 60 * 1000;
        const noites = (new Date(checkout.value) - new Date(checkin.value)) / umDia;
        precoTotal = noites * barco.precoNoite;
        resumoPreco.textContent = `${noites} noite(s) × ${barco.precoNoite}€ = Total: ${precoTotal}€`;
    }

    function atualizarTudo() {
        atualizarDatas();
        atualizarHospedes();
        atualizarPreco();
    }

    // Só corre na página de reservas
    if (formReserva && selectBarco) {
        obterBarcos()
            .then((barcos) => {
                listaDeBarcos = barcos;

                barcos.forEach((barco) => {
                    const opcao = document.createElement("option");
                    opcao.value = barco.id;
                    opcao.textContent = `${barco.nome} (${barco.precoNoite}€ / noite)`;
                    selectBarco.appendChild(opcao);
                });

                // Barco que veio no link (reservas.html?barco=iate)
                const barcoDoLink = new URLSearchParams(window.location.search).get("barco");
                if (barcoDoLink) {
                    selectBarco.value = barcoDoLink;
                }

                atualizarTudo();
            });

        selectBarco.addEventListener("change", atualizarTudo);
        checkin.addEventListener("change", atualizarTudo);
        checkout.addEventListener("change", atualizarTudo);
        atualizarDatas();

        formReserva.addEventListener("submit", (event) => {
            event.preventDefault();

            if (!formReserva.checkValidity()) {
                formReserva.reportValidity();
                return;
            }

            const dadosReserva = {
                nome: document.getElementById("nome").value.trim(),
                telefone: document.getElementById("telefone").value.trim(),
                barco: selectBarco.value,
                checkin: checkin.value,
                checkout: checkout.value,
                hospedes: hospedes.value,
                precoTotal: precoTotal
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
                    observacoes: `Cliente: ${dados.nome || ""} | Tel: ${dados.telefone || ""} | Total: ${dados.precoTotal || 0}€`.trim()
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
            window.location.href = "minha-area.html";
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
                window.location.href = "minha-area.html";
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

    // ===== Avaliações dos clientes (barcos.html) =====
    const listaAvaliacoes = document.getElementById("lista-avaliacoes");
    const formAvaliacao = document.getElementById("form-avaliacao");

    if (listaAvaliacoes && formAvaliacao && supabaseClient) {
        const avisoAvaliar = document.getElementById("aviso-avaliar");
        const selectAvaliacaoBarco = document.getElementById("avaliacao-barco");
        const mensagemAvaliacao = document.getElementById("mensagem-avaliacao");
        const nomesDosBarcos = {}; // ex.: { iate: "Iate Sunset Classic" }

        // Transforma um número em estrelas: 4 -> "★★★★☆"
        function desenharEstrelas(numero) {
            return "★".repeat(numero) + "☆".repeat(5 - numero);
        }

        // Lê as avaliações do Supabase e mostra-as na página
        async function carregarAvaliacoes() {
            const { data, error } = await supabaseClient
                .from("avaliacoes")
                .select("barco, nome, estrelas, comentario, created_at")
                .order("created_at", { ascending: false });

            if (error) {
                listaAvaliacoes.innerHTML = "<p>Não foi possível carregar as avaliações.</p>";
                return;
            }

            if (data.length === 0) {
                listaAvaliacoes.innerHTML = "<p>Ainda não há avaliações. Seja o primeiro a avaliar!</p>";
                return;
            }

            listaAvaliacoes.innerHTML = "";

            data.forEach((avaliacao) => {
                const artigo = document.createElement("article");
                artigo.className = "avaliacao";

                const titulo = document.createElement("h3");
                titulo.textContent = nomesDosBarcos[avaliacao.barco] || avaliacao.barco;

                const estrelas = document.createElement("p");
                estrelas.className = "estrelas";
                estrelas.textContent = desenharEstrelas(avaliacao.estrelas);
                estrelas.setAttribute("aria-label", `${avaliacao.estrelas} de 5 estrelas`);

                const comentario = document.createElement("p");
                comentario.textContent = avaliacao.comentario;

                const autor = document.createElement("p");
                autor.className = "nota-campo";
                const dataTexto = new Date(avaliacao.created_at).toLocaleDateString("pt-PT");
                autor.textContent = `${avaliacao.nome} · ${dataTexto}`;

                artigo.append(titulo, estrelas, comentario, autor);
                listaAvaliacoes.appendChild(artigo);
            });
        }

        // 1) Lê os barcos do JSON para o <select> e para os nomes; 2) mostra as avaliações
        obterBarcos()
            .then((barcos) => {
                barcos.forEach((barco) => {
                    nomesDosBarcos[barco.id] = barco.nome;

                    const opcao = document.createElement("option");
                    opcao.value = barco.id;
                    opcao.textContent = barco.nome;
                    selectAvaliacaoBarco.appendChild(opcao);
                });

                carregarAvaliacoes();
            });

        // Só mostra o formulário a quem tem sessão iniciada
        supabaseClient.auth.getUser().then(({ data }) => {
            if (data && data.user) {
                formAvaliacao.hidden = false;
                avisoAvaliar.hidden = true;
            }
        });

        // Publicar uma avaliação
        formAvaliacao.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!formAvaliacao.checkValidity()) {
                formAvaliacao.reportValidity();
                return;
            }

            const { data } = await supabaseClient.auth.getUser();
            const utilizador = data ? data.user : null;

            if (!utilizador) {
                mensagemAvaliacao.textContent = "Inicie sessão para publicar uma avaliação.";
                return;
            }

            const { error } = await supabaseClient
                .from("avaliacoes")
                .insert({
                    barco: selectAvaliacaoBarco.value,
                    nome: utilizador.user_metadata.nome_completo || "Cliente",
                    estrelas: Number(document.getElementById("avaliacao-estrelas").value),
                    comentario: document.getElementById("avaliacao-comentario").value.trim()
                });

            if (error) {
                mensagemAvaliacao.textContent = `Erro ao publicar a avaliação: ${error.message}`;
                return;
            }

            formAvaliacao.reset();
            mensagemAvaliacao.textContent = "Obrigado! A sua avaliação foi publicada.";
            carregarAvaliacoes();
        });
    }

    // ===== Área pessoal (minha-area.html) =====
    const listaReservas = document.getElementById("lista-reservas");

    if (listaReservas && supabaseClient) {
        const saudacao = document.getElementById("saudacao");
        const semSessao = document.getElementById("sem-sessao");
        const comSessao = document.getElementById("com-sessao");
        const mensagemArea = document.getElementById("mensagem-area");
        const btnTerminarSessao = document.getElementById("btn-terminar-sessao");
        const barcosPorId = {}; // ex.: { iate: { nome: "Iate Sunset Classic", precoNoite: 180, lotacao: 6 } }

        // "2026-12-27" -> "27/12/2026"
        function mostrarData(texto) {
            const [ano, mes, dia] = texto.split("-");
            return `${dia}/${mes}/${ano}`;
        }

        // Número de noites entre duas datas "AAAA-MM-DD"
        function noitesEntre(inicio, fim) {
            const umDia = 24 * 60 * 60 * 1000;
            return Math.round((new Date(fim) - new Date(inicio)) / umDia);
        }

        // Cria o cartão de uma reserva, com os botões Editar e Cancelar
        function criarCartaoReserva(reserva) {
            const barco = barcosPorId[reserva.barco];
            const nomeBarco = barco ? barco.nome : reserva.barco;
            const noites = noitesEntre(reserva.data_inicio, reserva.data_fim);

            const artigo = document.createElement("article");
            artigo.className = "cartao-reserva";

            const titulo = document.createElement("h3");
            titulo.textContent = nomeBarco;

            const datas = document.createElement("p");
            datas.textContent = `${mostrarData(reserva.data_inicio)} a ${mostrarData(reserva.data_fim)} (${noites} noite(s))`;

            const pessoas = document.createElement("p");
            pessoas.textContent = `Hóspedes: ${reserva.hospedes}`;

            const total = document.createElement("p");
            total.className = "preco";
            total.textContent = barco ? `Total: ${noites * barco.precoNoite}€` : "";

            // Botões
            const acoes = document.createElement("div");
            acoes.className = "acoes-reserva";

            const btnEditar = document.createElement("button");
            btnEditar.type = "button";
            btnEditar.className = "btn-secundario";
            btnEditar.textContent = "Editar";

            const btnCancelar = document.createElement("button");
            btnCancelar.type = "button";
            btnCancelar.className = "btn-secundario";
            btnCancelar.textContent = "Cancelar reserva";

            acoes.append(btnEditar, btnCancelar);

            // Formulário de edição (escondido até carregar em "Editar")
            const form = document.createElement("form");
            form.className = "form-reserva form-editar";
            form.hidden = true;
            form.innerHTML = `
                <div class="form-grupo">
                    <label for="inicio-${reserva.id}">Check-in *</label>
                    <input type="date" id="inicio-${reserva.id}" required>
                </div>
                <div class="form-grupo">
                    <label for="fim-${reserva.id}">Check-out *</label>
                    <input type="date" id="fim-${reserva.id}" required>
                </div>
                <div class="form-grupo">
                    <label for="hospedes-${reserva.id}">Hóspedes *</label>
                    <input type="number" id="hospedes-${reserva.id}" min="1" required>
                </div>
                <button type="submit" class="btn-enviar">Guardar alterações</button>
            `;

            const campoInicio = form.querySelector(`#inicio-${reserva.id}`);
            const campoFim = form.querySelector(`#fim-${reserva.id}`);
            const campoHospedes = form.querySelector(`#hospedes-${reserva.id}`);

            // Valores atuais e limites
            campoInicio.value = reserva.data_inicio;
            campoFim.value = reserva.data_fim;
            campoHospedes.value = reserva.hospedes;
            campoInicio.min = formatarData(new Date());
            campoFim.min = somarDias(reserva.data_inicio, 1);
            if (barco) {
                campoHospedes.max = barco.lotacao;
            }

            // O check-out tem de ser, no mínimo, o dia a seguir ao check-in
            campoInicio.addEventListener("change", () => {
                campoFim.min = somarDias(campoInicio.value, 1);
                if (campoFim.value < campoFim.min) {
                    campoFim.value = campoFim.min;
                }
            });

            // Mostrar / esconder o formulário
            btnEditar.addEventListener("click", () => {
                form.hidden = !form.hidden;
                btnEditar.textContent = form.hidden ? "Editar" : "Fechar edição";
            });

            // Guardar as alterações (UPDATE)
            form.addEventListener("submit", async (event) => {
                event.preventDefault();

                if (!form.checkValidity()) {
                    form.reportValidity();
                    return;
                }

                const { error } = await supabaseClient
                    .from("reservas")
                    .update({
                        data_inicio: campoInicio.value,
                        data_fim: campoFim.value,
                        hospedes: Number(campoHospedes.value)
                    })
                    .eq("id", reserva.id);

                if (error) {
                    mensagemArea.textContent = `Erro ao alterar a reserva: ${error.message}`;
                    return;
                }

                mensagemArea.textContent = "Reserva alterada com sucesso.";
                carregarReservas();
            });

            // Cancelar a reserva (DELETE)
            btnCancelar.addEventListener("click", async () => {
                const confirmar = confirm(`Tem a certeza que quer cancelar a reserva do ${nomeBarco}?`);
                if (!confirmar) return;

                const { error } = await supabaseClient
                    .from("reservas")
                    .delete()
                    .eq("id", reserva.id);

                if (error) {
                    mensagemArea.textContent = `Erro ao cancelar a reserva: ${error.message}`;
                    return;
                }

                mensagemArea.textContent = "Reserva cancelada.";
                carregarReservas();
            });

            artigo.append(titulo, datas, pessoas, total, acoes, form);
            return artigo;
        }

        // Lê as reservas do cliente (o RLS só devolve as do próprio utilizador)
        async function carregarReservas() {
            const { data, error } = await supabaseClient
                .from("reservas")
                .select("id, barco, data_inicio, data_fim, hospedes")
                .order("data_inicio", { ascending: true });

            if (error) {
                mensagemArea.textContent = `Erro ao carregar as reservas: ${error.message}`;
                return;
            }

            // Ignora reservas incompletas (sem barco ou sem datas)
            const reservas = data.filter((r) => r.barco && r.data_inicio && r.data_fim);

            listaReservas.innerHTML = "";

            if (reservas.length === 0) {
                listaReservas.innerHTML = '<p>Ainda não tem reservas. <a href="barcos.html">Veja os nossos barcos</a>.</p>';
                return;
            }

            reservas.forEach((reserva) => {
                listaReservas.appendChild(criarCartaoReserva(reserva));
            });
        }

        // Verifica a sessão: sem sessão mostra o aviso; com sessão mostra as reservas
        supabaseClient.auth.getUser().then(({ data }) => {
            const utilizador = data ? data.user : null;

            if (!utilizador) {
                saudacao.textContent = "Ainda não iniciou sessão.";
                semSessao.hidden = false;
                return;
            }

            saudacao.textContent = `Olá, ${utilizador.user_metadata.nome_completo || utilizador.email}!`;
            comSessao.hidden = false;

            // Se for administrador, mostra o link para a área de administração
            supabaseClient.from("administradores").select("user_id").then(({ data: admins }) => {
                if (admins && admins.length > 0) {
                    document.getElementById("link-admin").hidden = false;
                }
            });

            obterBarcos()
                .then((barcos) => {
                    barcos.forEach((barco) => {
                        barcosPorId[barco.id] = barco;
                    });
                    carregarReservas();
                });
        });

        // Terminar sessão
        btnTerminarSessao.addEventListener("click", async () => {
            await supabaseClient.auth.signOut();
            window.location.href = "index.html";
        });
    }

    // ===== Administração (admin.html) =====
    const painelAdmin = document.getElementById("painel-admin");

    if (painelAdmin && supabaseClient) {
        const estadoAdmin = document.getElementById("estado-admin");
        const formBarco = document.getElementById("form-barco");
        const tituloFormBarco = document.getElementById("titulo-form-barco");
        const campoId = document.getElementById("barco-id");
        const campoNome = document.getElementById("barco-nome");
        const campoLotacao = document.getElementById("barco-lotacao");
        const campoPreco = document.getElementById("barco-preco");
        const campoComprimento = document.getElementById("barco-comprimento");
        const campoImagem = document.getElementById("barco-imagem");
        const campoDescricao = document.getElementById("barco-descricao");
        const btnCancelarEdicao = document.getElementById("btn-cancelar-edicao");
        const mensagemBarcos = document.getElementById("mensagem-barcos");
        const tabelaBarcos = document.getElementById("tabela-barcos");
        const tabelaReservas = document.getElementById("tabela-reservas");

        let idEmEdicao = null;         // null = adicionar um barco novo; texto = id do barco a editar
        const nomesBarcosAdmin = {};   // ex.: { iate: "Iate Sunset Classic" }

        // Cria uma célula <td> com texto
        function celula(texto) {
            const td = document.createElement("td");
            td.textContent = texto;
            return td;
        }

        // Volta a pôr o formulário em modo "Adicionar barco"
        function limparFormularioBarco() {
            formBarco.reset();
            idEmEdicao = null;
            campoId.disabled = false;
            tituloFormBarco.textContent = "Adicionar barco";
            btnCancelarEdicao.hidden = true;
        }

        // Preenche o formulário com os dados de um barco, para o editar
        function editarBarco(barco) {
            idEmEdicao = barco.id;
            campoId.value = barco.id;
            campoId.disabled = true; // o identificador (chave primária) não se altera
            campoNome.value = barco.nome;
            campoLotacao.value = barco.lotacao;
            campoPreco.value = barco.precoNoite;
            campoComprimento.value = barco.comprimento || "";
            campoImagem.value = barco.imagem || "";
            campoDescricao.value = barco.descricao || "";
            tituloFormBarco.textContent = `Editar barco: ${barco.nome}`;
            btnCancelarEdicao.hidden = false;
            campoNome.focus();
        }

        // Remove um barco (DELETE)
        async function removerBarco(barco) {
            if (!confirm(`Tem a certeza que quer remover o ${barco.nome}?`)) return;

            const { error } = await supabaseClient
                .from("barcos")
                .delete()
                .eq("id", barco.id);

            if (error) {
                // 23503 = o barco está a ser usado em reservas ou avaliações (chave estrangeira)
                mensagemBarcos.textContent = error.code === "23503"
                    ? "Não é possível remover este barco: tem reservas ou avaliações associadas."
                    : `Erro ao remover o barco: ${error.message}`;
                return;
            }

            mensagemBarcos.textContent = "Barco removido.";
            carregarBarcosAdmin();
        }

        // Mostra todos os barcos na tabela, com os botões Editar e Remover
        async function carregarBarcosAdmin() {
            const barcos = await obterBarcos();
            tabelaBarcos.innerHTML = "";

            barcos.forEach((barco) => {
                nomesBarcosAdmin[barco.id] = barco.nome;

                const linha = document.createElement("tr");

                const btnEditar = document.createElement("button");
                btnEditar.type = "button";
                btnEditar.className = "btn-secundario";
                btnEditar.textContent = "Editar";
                btnEditar.addEventListener("click", () => editarBarco(barco));

                const btnRemover = document.createElement("button");
                btnRemover.type = "button";
                btnRemover.className = "btn-secundario";
                btnRemover.textContent = "Remover";
                btnRemover.addEventListener("click", () => removerBarco(barco));

                const acoes = document.createElement("div");
                acoes.className = "acoes-tabela";
                acoes.append(btnEditar, btnRemover);

                const celulaAcoes = document.createElement("td");
                celulaAcoes.appendChild(acoes);

                linha.append(celula(barco.nome), celula(barco.lotacao), celula(`${barco.precoNoite}€`), celulaAcoes);
                tabelaBarcos.appendChild(linha);
            });
        }

        // Mostra as reservas de todos os clientes (função da base de dados, só para administradores)
        async function carregarTodasReservas() {
            const { data, error } = await supabaseClient.rpc("todas_as_reservas");

            tabelaReservas.innerHTML = "";

            if (error) {
                tabelaReservas.innerHTML = `<tr><td colspan="5">Erro ao carregar as reservas: ${error.message}</td></tr>`;
                return;
            }

            data
                .filter((r) => r.barco && r.data_inicio && r.data_fim)
                .forEach((reserva) => {
                    const linha = document.createElement("tr");
                    const cliente = (reserva.observacoes || "").split("|")[0].replace("Cliente:", "").trim();

                    linha.append(
                        celula(nomesBarcosAdmin[reserva.barco] || reserva.barco),
                        celula(reserva.data_inicio.split("-").reverse().join("/")),
                        celula(reserva.data_fim.split("-").reverse().join("/")),
                        celula(reserva.hospedes),
                        celula(cliente)
                    );
                    tabelaReservas.appendChild(linha);
                });
        }

        // Guardar o barco: INSERT se for novo, UPDATE se estiver a editar
        formBarco.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!formBarco.checkValidity()) {
                formBarco.reportValidity();
                return;
            }

            const dados = {
                nome: campoNome.value.trim(),
                lotacao: Number(campoLotacao.value),
                preco_noite: Number(campoPreco.value),
                comprimento: campoComprimento.value.trim(),
                imagem: campoImagem.value.trim() || "images/logotipo.png",
                descricao: campoDescricao.value.trim()
            };

            let resultado;
            if (idEmEdicao) {
                resultado = await supabaseClient.from("barcos").update(dados).eq("id", idEmEdicao);
            } else {
                resultado = await supabaseClient.from("barcos").insert({ id: campoId.value.trim(), ...dados });
            }

            if (resultado.error) {
                // 23505 = já existe um barco com este identificador (chave primária repetida)
                mensagemBarcos.textContent = resultado.error.code === "23505"
                    ? "Já existe um barco com esse identificador."
                    : `Erro ao guardar o barco: ${resultado.error.message}`;
                return;
            }

            mensagemBarcos.textContent = idEmEdicao ? "Barco alterado com sucesso." : "Barco adicionado com sucesso.";
            limparFormularioBarco();
            carregarBarcosAdmin();
        });

        btnCancelarEdicao.addEventListener("click", limparFormularioBarco);

        // Só mostra o painel a utilizadores que estão na tabela administradores
        supabaseClient.auth.getUser().then(async ({ data }) => {
            const utilizador = data ? data.user : null;

            if (!utilizador) {
                estadoAdmin.innerHTML = 'Precisa de <a href="login.html">iniciar sessão</a> como administrador.';
                return;
            }

            const { data: admins } = await supabaseClient.from("administradores").select("user_id");

            if (!admins || admins.length === 0) {
                estadoAdmin.textContent = "Esta conta não tem permissões de administrador.";
                return;
            }

            estadoAdmin.textContent = `Sessão iniciada como administrador (${utilizador.email}).`;
            painelAdmin.hidden = false;

            await carregarBarcosAdmin();
            carregarTodasReservas();
        });
    }
});