// Each scene is a local example. The guide never sends a room command.
const homeChapters = [
    {
        topic:'Pair your room', art:'letter', action:['Open a sample letter','Fold it back'],
        title:'A home for two', path:'••• → Room settings',
        paired:'You’re already home. Find your private <b>pair code</b> in Room settings. To invite your partner, have them create their own account, enter the code and tap <b>Join shared room</b>.',
        text:'Create separate accounts with a username or email. One of you taps <b>Create shared room</b> and privately shares the pair code. The other enters it and taps <b>Join shared room</b>.',
        tip:'Your home stays saved when you both leave. Sign in on another device to pick up where you left off.'
    },
    {
        topic:'Move & look', art:'camera', action:['Try the viewfinder','Zoom back out'],
        title:'Find your favourite angle', path:'•••  Room options',
        text:'Drag the room to look around. On a phone, steer with the round joystick. On a keyboard, walk with <b>WASD</b> and use <b>Q / E</b> to move lower or higher.',
        tip:'In •••, tap a portrait to find that person. Try Motion, show character labels or tap Reset. The four squares below ••• open your actions.'
    },
    {
        topic:'Floors', art:'home', action:['Light up the attic','Head downstairs'],
        title:'Three floors, one home', path:'Floors → Choose a destination',
        text:'After pairing, tap the <b>stairs</b> on the right. From the bedroom, head downstairs to the living room or climb the ladder to the starlight attic. Use <b>Look around</b> for a closer view.',
        tip:'Changing floors moves you both and ends the current invitation. Each floor keeps its own decorations, letters and gifts.'
    },
    {
        topic:'Character', art:'knit', action:['Try a new colour','Try the first colour'],
        title:'Make a little you', path:'Four squares → Character',
        text:'Pick a look, then change your name, character type, build, height, hair, glasses, top and bottoms. Choose colours for your skin, hair, eyes and clothes.',
        tip:'Rotate the preview, try a dance or tap Close-up. Tap Save character when you’re ready for your partner to see.'
    },
    {
        topic:'Solo activities', art:'cup', action:['Try a quiet evening','Back to coffee'],
        title:'Share your day', path:'Four squares → Activity',
        text:'Choose availability and duration, then tap an activity. Read, study, exercise or sleep upstairs. Cook or watch TV downstairs. You can also type a <b>custom activity</b>.',
        tip:'Missing you sends a little heart. Your partner can see your activity even when you’re away from the app.'
    },
    {
        topic:'Time together', art:'cats', action:['Try a practice hug','Sit apart again'],
        title:'Meet me on the sofa', path:'Four squares → Together',
        text:'Invite your partner for a hug, a dance, a kiss or a make-out. Try reading or cuddling upstairs. Downstairs, have a movie night, cook together or try <b>Cook &amp; chat</b>.',
        tip:'Tap Invitation to accept or decline. Nothing starts until you both agree. Either person can end the moment.'
    },
    {
        topic:'Gifts & letters', art:'gift', action:['Unwrap a sample gift','Tie the ribbon'],
        title:'Leave a little surprise', path:'Four squares → Gifts &amp; letters',
        text:'For a gift, write a message and pick a spot <b>before</b> tapping the gift. For a letter, tap <b>Write a letter</b>, write as much as you like, drag the pin on the map and tap <b>Seal &amp; leave</b>.',
        tip:'On the same floor, tap a letter in the list to walk over and read it. Use View in room to find a gift.'
    },
    {
        topic:'Decor & lighting', art:'lamp', action:['Turn on the fairy lights','Dim the lights'],
        title:'Set the mood', path:'Four squares → Decorate',
        text:'Change wallpaper, colours, flooring, curtains, pillows, plushies and fairy lights. Downstairs, choose <b>Kitchen wing</b> or <b>Window nook</b>. In the attic, try a new sky, quilt or rafter garden.',
        tip:'In ••• → Room settings, set the time of day and switch individual lights on or off. Your partner sees these changes too.'
    },
    {
        topic:'Photos & books', art:'print', action:['Change the picture','Restore the scenery'],
        title:'Make it yours', path:'Four squares → Personalize',
        text:'Fill six photo frames, add initials or custom images as wall stickers, and arrange up to 24 favourite books with their own spine colours. Tap <b>Look</b> to see your work.',
        tip:'Only upload memories you’re both happy to store. Your shared room is access-controlled, but photos aren’t end-to-end encrypted.'
    },
    {
        topic:'Alerts & account', art:'phone', action:['Preview an alert','Clear the preview'],
        title:'Stay close on the go', path:'••• → Room settings',
        text:'Install the app, then enable notifications and send a test. Get alerts for invites, Missing you and activity changes. On iPhone, use <b>Safari → Share → Add to Home Screen</b> first.',
        tip:'Save a recovery code or verify an email for password resets. Deleting either account or using Delete shared room (creator only) erases the home for both of you.'
    }
];
