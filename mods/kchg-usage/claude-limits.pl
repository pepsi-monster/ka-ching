# KA-CHING!'s USAGE for Claude Code. Claude Code tells how much of its limits is used only to its status line, so this script
# stands there: it keeps those numbers (~/.cache/ka-ching/limits/claude.json) and prints nothing. Nobody but you puts it there,
# in ~/.claude/settings.json:
#
#   "statusLine": { "type": "command", "command": "perl ~/.config/herdr-app/mods/kchg-usage/claude-limits.pl" }
#
# You have a status line already? Put this before it, and yours, whatever it is, in the brackets. It gets the same input
# and shows as before:
#
#   "command": "perl ~/.config/herdr-app/mods/kchg-usage/claude-limits.pl --pass | (yours)"
#
# It reads what Claude Code hands it and the end of that session's conversation file (when was the last answer?). It reads
# no login, asks nobody, changes no setting.
use strict; use warnings;
use File::Path qw(make_path); use JSON::PP; use Time::Local qw(timegm);

binmode STDIN; binmode STDOUT;
# A status line that doesn't read its input is no reason to stop here.
$SIG{PIPE} = 'IGNORE';
my $in = do { local $/; <STDIN> } // '';
# Passed on first, and its end with it: the line behind doesn't wait for this one.
if (@ARGV && $ARGV[0] eq '--pass') { { no warnings; print $in } open STDOUT, '>', '/dev/null' }
eval { keep(); 1 };
exit 0;

sub keep {
  my $home = $ENV{HOME} or return;
  # Another settings folder is another login: its numbers would stand in for this one's.
  my $dir = $ENV{CLAUDE_CONFIG_DIR} // '';
  $dir =~ s{/+$}{};
  return if length $dir && $dir ne "$home/.claude";
  my $said = decode_json($in);
  my $all = ref $said->{rate_limits} eq 'HASH' ? $said->{rate_limits} : {};
  my %now;
  for my $k (qw(five_hour seven_day)) {
    my $w = $all->{$k};
    next unless ref $w eq 'HASH' && ($w->{used_percentage} // '') =~ /^\d+(\.\d+)?$/;
    $now{$k} = { used_percentage => $w->{used_percentage} + 0, resets_at => ($w->{resets_at} // '') =~ /^\d+(\.\d+)?$/ ? $w->{resets_at} + 0 : undef };
  }
  my $to = "$home/.cache/ka-ching/limits";
  my $old = do { my $h; open($h, '<', "$to/claude.json") ? do { local $/; eval { decode_json(<$h>) } } : undef };
  # No numbers yet (they come with a session's first answer): only that it is linked is kept, and only once.
  return if !%now && $old;
  # A session goes on showing the numbers of its own last answer, for days if it is idle: the newest answer's stay.
  my $asof = %now ? answered($said->{transcript_path}) : 0;
  return if $old && $asof < ($old->{asof} // 0);
  make_path($to);
  # Whole or not at all: written beside it, then put in its place.
  open(my $h, '>', "$to/.claude-$$") or return;
  my $ok = print $h JSON::PP->new->canonical->encode({ at => time, asof => $asof, rate_limits => %now ? \%now : undef });
  close $h && $ok && rename("$to/.claude-$$", "$to/claude.json") or unlink "$to/.claude-$$";
}

# When the session's last answer came: from its conversation's end.
sub answered {
  my ($file) = @_;
  open(my $h, '<', $file // '') or return 0;
  my $size = -s $h;
  seek $h, $size > 262144 ? $size - 262144 : 0, 0;
  my $end = do { local $/; <$h> } // '';
  for my $l (reverse split /\n/, $end) {
    next unless $l =~ /"type":"assistant"/;
    return timegm($6, $5, $4, $3, $2 - 1, $1) if $l =~ /"timestamp":"(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)/;
  }
  return 0;
}
