# Ka-Tick!'s example: says so when less than 10% of this Mac's disk is free, else prints nothing.
set -eu
disk=$(df -Pk "$HOME")
echo "$disk" | awk 'NR == 2 && $4 * 10 < $2 {
  print "key: disk-almost-full"
  printf "%.1f%% of the disk is free: %.0f of %.0f GB\n", $4 * 100 / $2, $4 * 1024 / 1e9, $2 * 1024 / 1e9
}'
