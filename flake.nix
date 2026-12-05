{
  description = "devShell for sublink-worker";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs, ... }: let
    # system should match the system you are running on
    system = "x86_64-linux";
  in {
    devShells."${system}".default = let
      pkgs = import nixpkgs { inherit system; };
    in
      pkgs.mkShell {
        packages = with pkgs; [
          nodejs_24
          pnpm
        ];

        # 等价于你的：
        # LD_LIBRARY_PATH = "${pkgs.stdenv.cc.cc.lib}/lib";
        LD_LIBRARY_PATH = "${pkgs.stdenv.cc.cc.lib}/lib";
      };
  };
}
