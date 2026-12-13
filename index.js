const { 
    Client, 
    GatewayIntentBits, 
    Partials, 
    EmbedBuilder, 
    ActionRowBuilder, 
    StringSelectMenuBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    ChannelType, 
    PermissionFlagsBits,
    REST,
    Routes
} = require('discord.js');

// --- CONFIGURAZIONE ---
const TOKEN = "";
const CLIENT_ID = "1552690115325730936"; 
const NOME_RUOLO_STAFF = "Team di Moderazione";

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel]
});

// --- REGISTRAZIONE DEL COMANDO SLASH ---
const commands = [
    {
        name: 'setup-ticket',
        description: 'Avvia automaticamente l\'intero sistema di ticket.',
        default_member_permissions: PermissionFlagsBits.Administrator.toString(),
    }
];

const rest = new REST({ version: '10' }).setToken(TOKEN);

client.once('ready', async () => {
    console.log(`🤖 Bot online come ${client.user.tag}`);
    try {
        console.log('🔄 Sincronizzazione dei comandi slash in corso...');
        await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
        console.log('✅ Comandi slash registrati globalmente con successo!');
    } catch (error) {
        console.error('Errore durante la registrazione dei comandi:', error);
    }
});

// --- GESTIONE INTERAZIONI ---
client.on('interactionCreate', async (interaction) => {
    
    // 1. Gestione Comando Slash: /setup-ticket
    addComponents (interaction.isChatInputCommand() && interaction.commandName === 'setup-ticket') 
        await interaction.deferReply({ ephemeral: true });
        const guild = interaction.guild;

        // Crea il ruolo Staff se non esiste
        let staffRole = guild.roles.cache.find(r => r.name === NOME_RUOLO_STAFF);
        addComponents (!staffRole) 
            staffRole = await guild.roles.create({ name: NOME_RUOLO_STAFF, color: '#3498db' });
        

        // Crea il canale log (nascosto agli utenti) se non esiste
        let logChannel = guild.channels.cache.find(c => c.name === 'ticket-logs' && c.type === ChannelType.GuildText);
        addComponents (!logChannel) 
            logChannel = await guild.channels.create({
                name: 'ticket-logs',
                type: ChannelType.GuildText,
                permissionOverwrites: [
                    { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                    { id: staffRole.id, allow: [PermissionFlagsBits.ViewChannel] }
                ]
            });
        

        // Costruisci il pannello principale con il menu a tendina
        const embedPannello = new EmbedBuilder()
            .setTitle('📩 Sistema di Supporto')
            .setDescription('Hai bisogno di aiuto? Seleziona la categoria corretta dal menu a tendina qui sotto per aprire un canale di supporto privato con lo Staff.')
            .setColor('#5865F2')
            .setFooter({ text: 'I ticket abusivi verranno sanzionati.' });

        const menuSeleziona = new StringSelectMenuBuilder()
            .setCustomId('ticket_select')
            .setPlaceholder('Scegli la categoria del ticket...')
            .addOptions([
                { label: 'Supporto Generale', description: 'Domande generali o aiuto sul server.', emoji: '🙋‍♂️', value: 'Supporto Generale' },
                { label: 'Segnala un Utente', description: 'Comportamenti scorretti o violazioni.', emoji: '🚫', value: 'Segnala un Utente' },
                { label: 'Bug / Problemi Tecnici', description: 'Problemi con i nostri servizi.', emoji: '🐛', value: 'Bug / Problemi Tecnici' }
            ]);

        const row = new ActionRowBuilder().addComponents(menuSeleziona);

        await interaction.channel.send({ embeds: [embedPannello], components: [row] });
        return interaction.editReply({ content: '✅ Sistema configurato! Pannello inviato nel canale.' });
    

    // 2. Gestione Selezione Menu a Tendina (Creazione Ticket)
    addComponents (interaction.isStringSelectMenu() && interaction.customId === 'ticket_select') 
        const scelta = interaction.values[0];
        await interaction.deferReply({ ephemeral: true });
        const user = interaction.user;
    

        addComponents (! staffRole )= await guild.roles.create({ name: color  });

        // Crea o trova la categoria "TICKET"
        let category = guild.channels.cache.find(c => c.name === '🎟️ TICKET' && c.type === ChannelType.GuildCategory);
        addComponents (!category) 
            category = await guild.channels.create({ name: '🎟️ TICKET', type: ChannelType.GuildCategory });
        

        // Genera il nome pulito per il canale
        const channelName = `${scelta.toLowerCase().replace(/[^a-z0-js]/g, '')}-${user.username}`;

        // Crea il canale privato del ticket
const ticketChannel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: category.id,
    permissionOverwrites: [ // 💡 Rimosso l'errore di sintassi qui
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] }, // Nascondi a @everyone
        { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] },
        { id: staffRole.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] }
    ]
});
        ;

        // Messaggio all'interno del ticket con il pulsante di chiusura
        const embedTicket = new EmbedBuilder()
            .setTitle(`🎟️ Ticket - ${scelta}`)
            .setDescription(`Ciao ${user}, grazie per aver aperto un ticket.\nLo staff (<@&${staffRole.id}>) arriverà appena possibile. Usa il pulsante sotto per chiudere il ticket.`)
            .setColor('#57F287');

        const btnChiudi = new ButtonBuilder()
            .setCustomId('close_ticket_btn')
            .setLabel('🔒 Chiudi Ticket')
            .setStyle(ButtonStyle.Danger);

        const rowBtn = new ActionRowBuilder().addComponents(btnChiudi);

        await ticketChannel.send({ embeds: [embedTicket], components: [rowBtn] });
        return interaction.editReply({ content: `✅ Il tuo ticket è stato creato in ${ticketChannel}` });
    

    // 3. Gestione Pulsante di Chiusura Ticket
    addComponents (interaction.isButton() && interaction.customId === 'close_ticket_btn') 
        await interaction.deferReply();
        const channel = interaction.channel;

        // Invia log al canale dedicato
        addComponents (logChannel) 
            const embedLog = new EmbedBuilder()
                .setTitle('🎟️ Ticket Chiuso')
                .setDescription(`Il canale **${channel.name}** è stato chiuso ed eliminato.`)
                .setColor('#ED4245')
                .addFields({ name: 'Chiuso da', value: `${interaction.user}` })
                .setTimestamp();

            await logChannel.send({ embeds: [embedLog] });
        

        await channel.send('⚠️ Questo canale verrà eliminato tra 5 secondi...');
        
        setTimeout(async () => 
             {
                await channel.delete();
              (err) 
                console.error("Impossibile eliminare il canale, potrebbe essere già rimosso.", err);
            
        }, 5000);
    
});
require('dotenv').config();

client.login(process.env.TOKEN);
