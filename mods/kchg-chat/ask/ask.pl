# A session asks the person for what it can't go on without: it shows on top of Ka-Chat!, the session's light turns red
# and a notice comes. Run it from the session's own terminal (SKILL.md beside this file says when):
#
#   perl ask.pl <<'EOF'                      the question, one line, 400 characters at most
#   <what you need>
#   EOF
#   perl ask.pl --option "Yes" --option "No" <<'EOF' … EOF    up to 4 answers to press, 60 characters each
#   perl ask.pl --clear                      take it back
#
# It writes one file, data/kchg-chat/pings/<terminal>.json in the Herdr home it lies in, and sends nothing anywhere. One
# open question a session: a new one replaces it.
use strict; use warnings; use utf8;
use Cwd qw(abs_path); use Encode qw(decode encode); use File::Basename qw(dirname); use File::Path qw(make_path); use File::Temp qw(tempfile); use JSON::PP; use Time::HiRes qw(time); use Unicode::Normalize qw(NFKC);

binmode STDERR, ':utf8';
sub stop { print STDERR "ask: $_[0]\n"; exit 1 }
my ($most, $long, $words) = (4, 60, 400);
# As the chat counts (UTF-16: an emoji is two), or it would show a part of an answer as the answer.
sub size { return length(encode('UTF-16LE', $_[0])) / 2 }
# As it reads: without the marks that don't show, one way of writing a letter, big or small.
sub seen { my $t = NFKC($_[0]); $t =~ s/[\p{Cf}\p{Default_Ignorable_Code_Point}]//g; $t =~ s/\s+/ /g; $t =~ s/^ | $//g; return lc $t }
my ($clear, @options);
my @args = map { decode('UTF-8', $_) } @ARGV;
while (@args) {
  my $a = shift @args;
  if ($a eq '--clear') { $clear = 1 }
  elsif ($a eq '--option') { my $o = shift(@args) // ''; $o =~ s/\s+/ /g; $o =~ s/^ | $//g; stop('--option needs its answer, as --option "Yes"') unless length seen($o); push @options, $o }
  else { stop("no such option: $a (the question itself comes in through <<'EOF')") }
}
my $who = $ENV{HC_TERMINAL_ID} // '';
stop('run it in a session\'s own terminal in Herdr') unless $who =~ /^[\w.-]+$/;
my $dir = dirname(abs_path($0)) . '/../../../data/kchg-chat/pings';
my $file = "$dir/$who.json";
if ($clear) { unlink $file; exit 0 }

stop("at most $most options") if @options > $most;
stop("an option is a short answer: $long characters at most") if grep { size($_) > $long } @options;
my %seen; stop('two options say the same') if grep { $seen{seen($_)}++ } @options;
stop("the question comes in through <<'EOF'") if -t STDIN;
binmode STDIN, ':utf8';
my $text = do { local $/; <STDIN> } // '';
$text =~ s/\s+/ /g; $text =~ s/^ | $//g;
stop('what do you need? (one line)') unless length seen($text);
stop("a question is $words characters at most (this one is " . size($text) . '): nothing was asked') if size($text) > $words;

# Only an agent's session asks: Herdr says which program a terminal runs.
my $said = do { open(my $p, '-|', 'hc', 'get', $who, '--json') or stop('hc isn\'t here: is this a terminal in Herdr?'); local $/; <$p> } // '';
my $g = eval { JSON::PP->new->utf8->decode($said) };
stop('no agent runs in this terminal') unless ref $g eq 'HASH' && ref $g->{status} eq 'HASH' && $g->{status}{app};

my %ask = (address => $who, text => $text, at => int(time() * 1000));
$ask{options} = \@options if @options;
make_path($dir);
# Whole or not at all: written beside it, then put in its place.
my ($h, $tmp) = tempfile('.ask-XXXXXX', DIR => $dir);
print $h JSON::PP->new->utf8->canonical->encode(\%ask);
close $h or stop("couldn't write it: $!");
rename $tmp, $file or stop("couldn't write it: $!");
